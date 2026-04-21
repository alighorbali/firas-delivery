-- ============================================================
-- FIRAS DÉLIVRY — Seed Data (Demo)
-- ============================================================
-- Run AFTER creating a super_admin user via Supabase Auth dashboard
-- Replace 'YOUR-SUPER-ADMIN-UUID' with the actual UUID

-- Sample restaurants (activate after assigning managers)
INSERT INTO public.restaurants (name, description, cuisine_type, address, city, governorate, phone, delivery_fee, min_order, avg_prep_time, status, is_open) VALUES
  ('Pizza Palace Sousse',    'Les meilleures pizzas de Sousse', 'Italienne',  'Av. Léopold Senghor, Sousse',    'Sousse', 'Sousse', '+216 73 000 001', 3.000, 15.000, 25, 'active', TRUE),
  ('Burger Bros',            'Burgers artisanaux et frites',   'Fast-Food',  'Rue de la Corniche, Sousse',     'Sousse', 'Sousse', '+216 73 000 002', 2.500, 12.000, 20, 'active', TRUE),
  ('Tunisian Flavors',       'Cuisine tunisienne authentique', 'Tunisienne', 'Médina de Sousse',               'Sousse', 'Sousse', '+216 73 000 003', 2.000, 10.000, 35, 'active', FALSE),
  ('Sushi Sfax Express',     'Sushi frais livré rapidement',   'Japonaise',  'Zone Touristique, Hammamet',     'Hammam-Sousse', 'Sousse', '+216 73 000 004', 4.000, 20.000, 40, 'active', TRUE),
  ('Café Medina',            'Sandwichs, salades, jus',        'Café',       'Place Farhat Hached, Sousse',   'Sousse', 'Sousse', '+216 73 000 005', 1.500, 8.000,  15, 'active', TRUE);

-- ── IMPORTANT: After running this seed ──────────────────────
-- 1. Create users via Supabase Auth or signup flow
-- 2. In Supabase dashboard, set role in profiles table:
--    UPDATE profiles SET role = 'super_admin' WHERE id = '<your-uuid>';
-- 3. Assign restaurant managers:
--    UPDATE restaurants SET manager_id = '<restaurateur-uuid>' WHERE name = 'Pizza Palace Sousse';
