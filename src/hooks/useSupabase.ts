import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Restaurant, Product, Order, Profile } from '@/types'

// ── useRestaurants ────────────────────────────────────────────
export function useRestaurants() {
  const [data, setData] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    const { data: rows, error: err } = await supabase
      .from('restaurants')
      .select('*')
      .eq('status', 'active')
      .order('is_open', { ascending: false })
      .order('rating', { ascending: false })
    if (err) setError(err.message)
    else setData(rows as Restaurant[])
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])
  return { data, loading, error, refetch: fetch }
}

// ── useRestaurant ─────────────────────────────────────────────
export function useRestaurant(id: string | undefined) {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    async function fetch() {
      setLoading(true)
      const [restRes, prodRes] = await Promise.all([
        supabase.from('restaurants').select('*').eq('id', id).single(),
        supabase.from('products').select('*, categories(name)').eq('restaurant_id', id)
          .eq('is_available', true).order('sort_order')
      ])
      setRestaurant(restRes.data as Restaurant)
      setProducts(prodRes.data as Product[] || [])
      setLoading(false)
    }
    fetch()
  }, [id])

  return { restaurant, products, loading }
}

// ── useMyOrders ───────────────────────────────────────────────
export function useMyOrders(clientId: string | undefined) {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!clientId) return

    async function fetch() {
      setLoading(true)
      const { data } = await supabase
        .from('orders')
        .select('*, restaurants(id, name, logo_url), order_items(*)')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false })
      setOrders(data as Order[] || [])
      setLoading(false)
    }

    fetch()

    // Realtime updates for active orders
    const channel = supabase
      .channel(`orders-client-${clientId}`)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'orders',
        filter: `client_id=eq.${clientId}`
      }, () => fetch())
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [clientId])

  return { orders, loading }
}

// ── useOrder ──────────────────────────────────────────────────
export function useOrder(orderId: string | undefined) {
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!orderId) return

    async function fetch() {
      setLoading(true)
      const { data } = await supabase
        .from('orders')
        .select('*, restaurants(id, name, logo_url, phone), profiles(full_name, phone), order_items(*)')
        .eq('id', orderId)
        .single()
      setOrder(data as Order)
      setLoading(false)
    }

    fetch()

    // Live tracking realtime
    const channel = supabase
      .channel(`order-detail-${orderId}`)
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'orders',
        filter: `id=eq.${orderId}`
      }, (payload) => {
        setOrder(prev => prev ? { ...prev, ...payload.new } : null)
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [orderId])

  return { order, loading }
}

// ── useRestaurantOrders ───────────────────────────────────────
export function useRestaurantOrders(restaurantId: string | undefined) {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!restaurantId) return
    setLoading(true)
    const { data } = await supabase
      .from('orders')
      .select('*, profiles(full_name, phone), order_items(*)')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false })
    setOrders(data as Order[] || [])
    setLoading(false)
  }, [restaurantId])

  useEffect(() => {
    fetch()
    if (!restaurantId) return

    const channel = supabase
      .channel(`restaurant-orders-${restaurantId}`)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'orders',
        filter: `restaurant_id=eq.${restaurantId}`
      }, () => fetch())
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, fetch])

  return { orders, loading, refetch: fetch }
}

// ── useMyRestaurant ───────────────────────────────────────────
export function useMyRestaurant(managerId: string | undefined) {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!managerId) return
    setLoading(true)
    const { data } = await supabase
      .from('restaurants')
      .select('*')
      .eq('manager_id', managerId)
      .single()
    setRestaurant(data as Restaurant)
    setLoading(false)
  }, [managerId])

  useEffect(() => { fetch() }, [fetch])
  return { restaurant, loading, refetch: fetch }
}

// ── useAdminStats ─────────────────────────────────────────────
export function useAdminStats() {
  const [stats, setStats] = useState({
    users: 0, restaurants: 0, orders: 0,
    revenue: 0, pending: 0, delivering: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetch() {
      setLoading(true)
      const [usersRes, restRes, ordersRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('restaurants').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('orders').select('total, status')
      ])
      const orders = ordersRes.data || []
      setStats({
        users: usersRes.count || 0,
        restaurants: restRes.count || 0,
        orders: orders.length,
        revenue: orders.filter(o => o.status === 'delivered').reduce((s, o) => s + Number(o.total), 0),
        pending: orders.filter(o => o.status === 'pending').length,
        delivering: orders.filter(o => o.status === 'delivering').length
      })
      setLoading(false)
    }
    fetch()
  }, [])

  return { stats, loading }
}
