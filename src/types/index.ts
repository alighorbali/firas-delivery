export type UserRole = 'client' | 'restaurateur' | 'super_admin'
export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivering' | 'delivered' | 'cancelled'
export type RestaurantStatus = 'pending' | 'active' | 'suspended'

export interface Profile {
  id: string
  full_name: string
  phone: string | null
  address: string | null
  avatar_url: string | null
  role: UserRole
  is_banned: boolean
  created_at: string
  updated_at: string
}

export interface Restaurant {
  id: string
  name: string
  description: string | null
  cuisine_type: string | null
  address: string
  city: string
  governorate: string
  phone: string | null
  logo_url: string | null
  cover_url: string | null
  manager_id: string | null
  status: RestaurantStatus
  is_open: boolean
  delivery_fee: number
  min_order: number
  avg_prep_time: number
  rating: number | null
  rating_count: number
  created_at: string
  updated_at: string
}

export interface Category {
  id: string
  restaurant_id: string
  name: string
  sort_order: number
  created_at: string
}

export interface Product {
  id: string
  restaurant_id: string
  category_id: string | null
  name: string
  description: string | null
  price: number
  image_url: string | null
  is_available: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Order {
  id: string
  client_id: string
  restaurant_id: string
  status: OrderStatus
  delivery_address: string
  delivery_phone: string
  delivery_fee: number
  subtotal: number
  total: number
  notes: string | null
  estimated_delivery: string | null
  delivered_at: string | null
  cancelled_at: string | null
  cancel_reason: string | null
  created_at: string
  updated_at: string
  // Joined
  restaurants?: Pick<Restaurant, 'id' | 'name' | 'logo_url' | 'phone'>
  profiles?: Pick<Profile, 'id' | 'full_name' | 'phone'>
  order_items?: OrderItem[]
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  name: string
  price: number
  quantity: number
  subtotal: number
}

export interface CartItem {
  product: Product
  quantity: number
}

export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> }
      restaurants: { Row: Restaurant; Insert: Partial<Restaurant>; Update: Partial<Restaurant> }
      categories: { Row: Category; Insert: Partial<Category>; Update: Partial<Category> }
      products: { Row: Product; Insert: Partial<Product>; Update: Partial<Product> }
      orders: { Row: Order; Insert: Partial<Order>; Update: Partial<Order> }
      order_items: { Row: OrderItem; Insert: Partial<OrderItem>; Update: Partial<OrderItem> }
    }
  }
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending:    'En attente',
  confirmed:  'Confirmée',
  preparing:  'En préparation',
  ready:      'Prête',
  delivering: 'En livraison',
  delivered:  'Livrée',
  cancelled:  'Annulée'
}

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  pending:    'bg-yellow-100 text-yellow-800',
  confirmed:  'bg-blue-100 text-blue-800',
  preparing:  'bg-orange-100 text-orange-800',
  ready:      'bg-purple-100 text-purple-800',
  delivering: 'bg-brand-100 text-brand-800',
  delivered:  'bg-green-100 text-green-800',
  cancelled:  'bg-red-100 text-red-800'
}
