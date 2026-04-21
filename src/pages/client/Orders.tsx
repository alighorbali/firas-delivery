import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Package } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { Spinner, EmptyState, Badge } from '@/components/ui'
import { formatPrice, formatRelative } from '@/lib/utils'
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/types'
import type { Order } from '@/types'

export function OrdersPage() {
  const navigate = useNavigate()
  const profile = useAuthStore(s => s.profile)
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    fetchOrders()

    // Realtime subscription
    const channel = supabase
      .channel('client-orders')
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'orders',
        filter: `client_id=eq.${profile.id}`
      }, (payload) => {
        setOrders(prev => prev.map(o => o.id === payload.new.id ? { ...o, ...payload.new } : o))
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [profile])

  async function fetchOrders() {
    setLoading(true)
    const { data } = await supabase
      .from('orders')
      .select('*, restaurants(id, name, logo_url)')
      .eq('client_id', profile!.id)
      .order('created_at', { ascending: false })

    setOrders(data as Order[] || [])
    setLoading(false)
  }

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>
  if (orders.length === 0) return (
    <EmptyState icon="📦" title="Aucune commande" description="Vos commandes apparaîtront ici"
      action={<button onClick={() => navigate('/')} className="text-brand-600 font-medium text-sm">Voir les restaurants →</button>} />
  )

  const activeOrders = orders.filter(o => !['delivered', 'cancelled'].includes(o.status))
  const pastOrders = orders.filter(o => ['delivered', 'cancelled'].includes(o.status))

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold font-display">Mes commandes</h1>

      {activeOrders.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-gray-500 mb-3">En cours</h2>
          <div className="space-y-3">
            {activeOrders.map(order => <OrderCard key={order.id} order={order} />)}
          </div>
        </section>
      )}

      {pastOrders.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-gray-500 mb-3">Historique</h2>
          <div className="space-y-3">
            {pastOrders.map(order => <OrderCard key={order.id} order={order} />)}
          </div>
        </section>
      )}
    </div>
  )
}

function OrderCard({ order }: { order: Order }) {
  const navigate = useNavigate()
  const isActive = !['delivered', 'cancelled'].includes(order.status)

  return (
    <div
      onClick={() => navigate(`/orders/${order.id}`)}
      className="bg-white rounded-2xl p-4 shadow-card border border-gray-100 cursor-pointer hover:shadow-card-hover transition-all"
    >
      <div className="flex items-start justify-between mb-2">
        <div>
          <h3 className="font-semibold text-gray-900">{(order as any).restaurants?.name || 'Restaurant'}</h3>
          <p className="text-xs text-gray-400 mt-0.5">{formatRelative(order.created_at)}</p>
        </div>
        <ChevronRight size={18} className="text-gray-300" />
      </div>

      <div className="flex items-center justify-between">
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${ORDER_STATUS_COLORS[order.status]}`}>
          {isActive && <span className="inline-block w-1.5 h-1.5 bg-current rounded-full mr-1.5 animate-pulse" />}
          {ORDER_STATUS_LABELS[order.status]}
        </span>
        <span className="font-bold text-gray-900">{formatPrice(order.total)}</span>
      </div>
    </div>
  )
}
