-- ============================================================
-- FIRAS DÉLIVRY — Migration 001 : Schéma complet
-- ============================================================

-- ── Extensions ──────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ── Enum types ───────────────────────────────────────────────
CREATE TYPE user_role AS ENUM ('client', 'restaurateur', 'super_admin');
CREATE TYPE order_status AS ENUM (
  'pending',      -- En attente de confirmation restaurant
  'confirmed',    -- Confirmée par le restaurant
  'preparing',    -- En préparation
  'ready',        -- Prête pour le livreur
  'delivering',   -- En cours de livraison
  'delivered',    -- Livrée
  'cancelled'     -- Annulée
);
CREATE TYPE restaurant_status AS ENUM ('pending', 'active', 'suspended');

-- ── Table: profiles ──────────────────────────────────────────
CREATE TABLE public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT NOT NULL DEFAULT '',
  phone       TEXT,
  address     TEXT,
  avatar_url  TEXT,
  role        user_role NOT NULL DEFAULT 'client',
  is_banned   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Table: restaurants ───────────────────────────────────────
CREATE TABLE public.restaurants (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL,
  description     TEXT,
  cuisine_type    TEXT,
  address         TEXT NOT NULL,
  city            TEXT NOT NULL DEFAULT 'Sousse',
  governorate     TEXT NOT NULL DEFAULT 'Sousse',
  phone           TEXT,
  logo_url        TEXT,
  cover_url       TEXT,
  manager_id      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status          restaurant_status NOT NULL DEFAULT 'pending',
  is_open         BOOLEAN NOT NULL DEFAULT FALSE,
  delivery_fee    DECIMAL(8,3) NOT NULL DEFAULT 3.000,
  min_order       DECIMAL(8,3) NOT NULL DEFAULT 10.000,
  avg_prep_time   INTEGER NOT NULL DEFAULT 30, -- minutes
  rating          DECIMAL(3,2) DEFAULT NULL,
  rating_count    INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Table: categories ────────────────────────────────────────
CREATE TABLE public.categories (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Table: products ──────────────────────────────────────────
CREATE TABLE public.products (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  category_id   UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name          TEXT NOT NULL,
  description   TEXT,
  price         DECIMAL(8,3) NOT NULL,
  image_url     TEXT,
  is_available  BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Table: orders ────────────────────────────────────────────
CREATE TABLE public.orders (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id       UUID NOT NULL REFERENCES public.profiles(id),
  restaurant_id   UUID NOT NULL REFERENCES public.restaurants(id),
  status          order_status NOT NULL DEFAULT 'pending',
  delivery_address TEXT NOT NULL,
  delivery_phone  TEXT NOT NULL,
  delivery_fee    DECIMAL(8,3) NOT NULL,
  subtotal        DECIMAL(8,3) NOT NULL,
  total           DECIMAL(8,3) NOT NULL,
  notes           TEXT,
  estimated_delivery TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ,
  cancelled_at    TIMESTAMPTZ,
  cancel_reason   TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Table: order_items ───────────────────────────────────────
CREATE TABLE public.order_items (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id    UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES public.products(id),
  name        TEXT NOT NULL,  -- snapshot at order time
  price       DECIMAL(8,3) NOT NULL, -- snapshot
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  subtotal    DECIMAL(8,3) NOT NULL
);

-- ── Table: ratings ───────────────────────────────────────────
CREATE TABLE public.ratings (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id      UUID NOT NULL UNIQUE REFERENCES public.orders(id),
  client_id     UUID NOT NULL REFERENCES public.profiles(id),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id),
  score         SMALLINT NOT NULL CHECK (score BETWEEN 1 AND 5),
  comment       TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Indexes ──────────────────────────────────────────────────
CREATE INDEX idx_restaurants_manager ON public.restaurants(manager_id);
CREATE INDEX idx_restaurants_status  ON public.restaurants(status);
CREATE INDEX idx_products_restaurant ON public.products(restaurant_id);
CREATE INDEX idx_products_category   ON public.products(category_id);
CREATE INDEX idx_orders_client       ON public.orders(client_id);
CREATE INDEX idx_orders_restaurant   ON public.orders(restaurant_id);
CREATE INDEX idx_orders_status       ON public.orders(status);
CREATE INDEX idx_order_items_order   ON public.order_items(order_id);
CREATE INDEX idx_ratings_restaurant  ON public.ratings(restaurant_id);

-- ── Full-text search on restaurants ─────────────────────────
CREATE INDEX idx_restaurants_search ON public.restaurants
  USING gin((name || ' ' || COALESCE(cuisine_type,'') || ' ' || city) gin_trgm_ops);

-- ── Updated_at trigger ───────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_restaurants_updated BEFORE UPDATE ON public.restaurants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── Auto-create profile on signup ────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'client')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── Rating average update trigger ────────────────────────────
CREATE OR REPLACE FUNCTION update_restaurant_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.restaurants
  SET
    rating = (SELECT AVG(score) FROM public.ratings WHERE restaurant_id = NEW.restaurant_id),
    rating_count = (SELECT COUNT(*) FROM public.ratings WHERE restaurant_id = NEW.restaurant_id)
  WHERE id = NEW.restaurant_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_rating_updated AFTER INSERT OR UPDATE ON public.ratings
  FOR EACH ROW EXECUTE FUNCTION update_restaurant_rating();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================
ALTER TABLE public.profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings     ENABLE ROW LEVEL SECURITY;

-- ── Helper: get current user role ────────────────────────────
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS user_role AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
  SELECT get_my_role() = 'super_admin';
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_restaurant_manager(restaurant_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.restaurants
    WHERE id = restaurant_id AND manager_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ── PROFILES policies ────────────────────────────────────────
CREATE POLICY "profiles: view own" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR is_super_admin());

CREATE POLICY "profiles: update own" ON public.profiles
  FOR UPDATE USING (id = auth.uid() OR is_super_admin());

CREATE POLICY "profiles: admin full" ON public.profiles
  FOR ALL USING (is_super_admin());

-- ── RESTAURANTS policies ─────────────────────────────────────
CREATE POLICY "restaurants: public read active" ON public.restaurants
  FOR SELECT USING (status = 'active' OR manager_id = auth.uid() OR is_super_admin());

CREATE POLICY "restaurants: manager update" ON public.restaurants
  FOR UPDATE USING (manager_id = auth.uid() OR is_super_admin());

CREATE POLICY "restaurants: admin all" ON public.restaurants
  FOR ALL USING (is_super_admin());

-- ── CATEGORIES policies ──────────────────────────────────────
CREATE POLICY "categories: public read" ON public.categories FOR SELECT USING (TRUE);

CREATE POLICY "categories: manager write" ON public.categories
  FOR ALL USING (is_restaurant_manager(restaurant_id) OR is_super_admin());

-- ── PRODUCTS policies ────────────────────────────────────────
CREATE POLICY "products: public read available" ON public.products
  FOR SELECT USING (is_available = TRUE OR is_restaurant_manager(restaurant_id) OR is_super_admin());

CREATE POLICY "products: manager write" ON public.products
  FOR ALL USING (is_restaurant_manager(restaurant_id) OR is_super_admin());

-- ── ORDERS policies ──────────────────────────────────────────
CREATE POLICY "orders: client view own" ON public.orders
  FOR SELECT USING (
    client_id = auth.uid()
    OR is_restaurant_manager(restaurant_id)
    OR is_super_admin()
  );

CREATE POLICY "orders: client insert" ON public.orders
  FOR INSERT WITH CHECK (client_id = auth.uid());

CREATE POLICY "orders: restaurant/admin update" ON public.orders
  FOR UPDATE USING (
    is_restaurant_manager(restaurant_id)
    OR is_super_admin()
    OR (client_id = auth.uid() AND status = 'pending') -- client can cancel pending
  );

-- ── ORDER_ITEMS policies ─────────────────────────────────────
CREATE POLICY "order_items: view via order" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (o.client_id = auth.uid()
          OR is_restaurant_manager(o.restaurant_id)
          OR is_super_admin())
    )
  );

CREATE POLICY "order_items: insert with order" ON public.order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND o.client_id = auth.uid()
    )
  );

-- ── RATINGS policies ─────────────────────────────────────────
CREATE POLICY "ratings: public read" ON public.ratings FOR SELECT USING (TRUE);

CREATE POLICY "ratings: client insert delivered" ON public.ratings
  FOR INSERT WITH CHECK (
    client_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND o.client_id = auth.uid()
        AND o.status = 'delivered'
    )
  );

-- ── Enable Realtime on orders ────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.products;

-- ── Storage Buckets ──────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('restaurants', 'restaurants', TRUE),
  ('products',    'products',    TRUE),
  ('avatars',     'avatars',     TRUE)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "storage: public read" ON storage.objects
  FOR SELECT USING (bucket_id IN ('restaurants', 'products', 'avatars'));

CREATE POLICY "storage: auth upload" ON storage.objects
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "storage: auth update own" ON storage.objects
  FOR UPDATE USING (auth.uid() = owner);

CREATE POLICY "storage: auth delete own" ON storage.objects
  FOR DELETE USING (auth.uid() = owner);
