import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Phone, MapPin, Clock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Spinner, EmptyState, Button } from '@/components/ui'
import { formatPrice, formatDate } from '@/lib/utils'
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/types'
import type { Order, OrderStatus } from '@/types'

const STATUS_STEPS: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready', 'delivering', 'delivered']

const STATUS_ICONS: Record<string, string> = {
  pending: '⏳', confirmed: '✅', preparing: '👨‍🍳', ready: '🛵', delivering: '🛵', delivered: '🎉', cancelled: '❌'
}

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    fetchOrder(id)

    // Realtime live tracking
    const channel = supabase
      .channel(`order-${id}`)
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'orders',
        filter: `id=eq.${id}`
      }, (payload) => {
        setOrder(prev => prev ? { ...prev, ...payload.new } : null)
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [id])

  async function fetchOrder(orderId: string) {
    setLoading(true)
    const { data } = await supabase
      .from('orders')
      .select('*, restaurants(id, name, logo_url, phone), order_items(*)')
      .eq('id', orderId)
      .single()
    setOrder(data as Order)
    setLoading(false)
  }

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>
  if (!order) return <EmptyState title="Commande introuvable" />

  const isCancelled = order.status === 'cancelled'
  const isDelivered = order.status === 'delivered'
  const currentStep = STATUS_STEPS.indexOf(order.status)
  const restaurant = (order as any).restaurants

  return (
    <div className="space-y-4 -mx-4">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-gray-100 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate('/orders')} className="w-9 h-9 rounded-full bg-surface-100 flex items-center justify-center">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="font-bold text-gray-900">Commande #{order.id.slice(-6).toUpperCase()}</h1>
          <p className="text-xs text-gray-400">{formatDate(order.created_at)}</p>
        </div>
        <span className={`ml-auto text-xs font-semibold px-2.5 py-1 rounded-full ${ORDER_STATUS_COLORS[order.status]}`}>
          {ORDER_STATUS_LABELS[order.status]}
        </span>
      </div>

      <div className="px-4 space-y-4">
        {/* Live tracking stepper */}
        {!isCancelled && (
          <div className="bg-white rounded-2xl p-5 shadow-card border border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-4">
              Suivi en temps réel
              {!isDelivered && <span className="ml-2 inline-block w-2 h-2 bg-brand-500 rounded-full animate-pulse" />}
            </h3>
            <div className="space-y-4">
              {STATUS_STEPS.map((step, idx) => {
                const done = idx <= currentStep
                const active = idx === currentStep
                return (
                  <div key={step} className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-lg flex-shrink-0 transition-all ${
                      done ? 'bg-brand-500' : 'bg-surface-100'
                    } ${active ? 'shadow-lg scale-110' : ''}`}>
                      {done ? STATUS_ICONS[step] : <span className="w-3 h-3 rounded-full bg-gray-300 block" />}
                    </div>
                    <div className="flex-1">
                      <p className={`text-sm font-medium ${done ? 'text-gray-900' : 'text-gray-400'}`}>
                        {ORDER_STATUS_LABELS[step]}
                      </p>
                      {active && step === 'delivering' && (
                        <p className="text-xs text-brand-600 font-medium animate-pulse">Votre livreur est en route !</p>
                      )}
                    </div>
                    {done && !active && <span className="text-green-500 text-lg">✓</span>}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {isCancelled && (
          <div className="bg-red-50 border border-red-100 rounded-2xl p-4">
            <p className="text-red-700 font-medium">❌ Commande annulée</p>
            {order.cancel_reason && <p className="text-red-500 text-sm mt-1">{order.cancel_reason}</p>}
          </div>
        )}

        {/* Restaurant info */}
        {restaurant && (
          <div className="bg-white rounded-2xl p-4 shadow-card border border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-3">Restaurant</h3>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-800">{restaurant.name}</p>
              </div>
              {restaurant.phone && (
                <a href={`tel:${restaurant.phone}`} className="flex items-center gap-1.5 text-brand-600 text-sm font-medium">
                  <Phone size={14} /> Appeler
                </a>
              )}
            </div>
          </div>
        )}

        {/* Delivery address */}
        <div className="bg-white rounded-2xl p-4 shadow-card border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-2">Livraison</h3>
          <div className="flex items-start gap-2 text-sm text-gray-600">
            <MapPin size={16} className="text-brand-500 mt-0.5 flex-shrink-0" />
            <p>{order.delivery_address}</p>
          </div>
          {order.estimated_delivery && (
            <div className="flex items-center gap-2 text-sm text-gray-600 mt-2">
              <Clock size={16} className="text-brand-500" />
              <p>Livraison estimée : {formatDate(order.estimated_delivery)}</p>
            </div>
          )}
        </div>

        {/* Order items */}
        <div className="bg-white rounded-2xl p-4 shadow-card border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-3">Articles commandés</h3>
          <div className="space-y-2">
            {(order.order_items || []).map(item => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="text-gray-700">{item.quantity}× {item.name}</span>
                <span className="font-medium text-gray-900">{formatPrice(item.subtotal)}</span>
              </div>
            ))}
          </div>
          {order.notes && (
            <p className="text-xs text-gray-400 mt-3 pt-3 border-t border-gray-100">
              📝 {order.notes}
            </p>
          )}

          {/* Totals */}
          <div className="mt-3 pt-3 border-t border-gray-100 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Sous-total</span><span>{formatPrice(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>Livraison</span><span>{formatPrice(order.delivery_fee)}</span>
            </div>
            <div className="flex justify-between font-bold text-gray-900 text-base">
              <span>Total</span><span className="text-brand-600">{formatPrice(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Reorder */}
        {isDelivered && (
          <Button variant="outline" className="w-full" onClick={() => navigate('/')}>
            🔄 Commander à nouveau
          </Button>
        )}
      </div>
    </div>
  )
}
