import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Minus, Plus, Trash2, ShoppingBag } from 'lucide-react'
import { useCartStore } from '@/store/cartStore'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'
import { Button, Input, Textarea, EmptyState } from '@/components/ui'
import { formatPrice } from '@/lib/utils'
import toast from 'react-hot-toast'

export function CartPage() {
  const navigate = useNavigate()
  const profile = useAuthStore(s => s.profile)
  const { items, restaurantId, restaurantName, subtotal, updateQuantity, removeItem, clearCart } = useCartStore()

  const [deliveryAddress, setDeliveryAddress] = useState(profile?.address || '')
  const [deliveryPhone, setDeliveryPhone] = useState(profile?.phone || '')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)

  // We hardcode 3 DT delivery fee for now (would normally come from restaurant)
  const deliveryFee = 3.0
  const total = subtotal() + deliveryFee

  if (items.length === 0) return (
    <EmptyState
      icon="🛒"
      title="Votre panier est vide"
      description="Parcourez nos restaurants et ajoutez des articles à votre panier"
      action={<Button onClick={() => navigate('/')}>Voir les restaurants</Button>}
    />
  )

  async function handleCheckout() {
    if (!deliveryAddress.trim()) { toast.error('Adresse de livraison requise'); return }
    if (!deliveryPhone.trim()) { toast.error('Numéro de téléphone requis'); return }
    if (!restaurantId || !profile) return

    setLoading(true)

    try {
      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          client_id: profile.id,
          restaurant_id: restaurantId,
          status: 'pending',
          delivery_address: deliveryAddress,
          delivery_phone: deliveryPhone,
          delivery_fee: deliveryFee,
          subtotal: subtotal(),
          total,
          notes: notes || null
        })
        .select()
        .single()

      if (orderError) throw orderError

      // Insert order items
      const orderItems = items.map(item => ({
        order_id: order.id,
        product_id: item.product.id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        subtotal: item.product.price * item.quantity
      }))

      const { error: itemsError } = await supabase.from('order_items').insert(orderItems)
      if (itemsError) throw itemsError

      clearCart()
      toast.success('Commande passée avec succès ! 🎉')
      navigate(`/orders/${order.id}`)
    } catch (err: any) {
      toast.error(err.message || 'Erreur lors de la commande')
    }

    setLoading(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold font-display">Mon panier</h1>
        <span className="text-sm text-gray-500">{restaurantName}</span>
      </div>

      {/* Items */}
      <div className="space-y-3">
        {items.map(({ product, quantity }) => (
          <div key={product.id} className="flex items-center gap-3 bg-white rounded-2xl p-4 shadow-card border border-gray-100">
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-gray-900 text-sm">{product.name}</h4>
              <p className="text-brand-600 font-bold text-sm mt-0.5">{formatPrice(product.price)}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => updateQuantity(product.id, quantity - 1)}
                className="w-8 h-8 rounded-full bg-surface-100 flex items-center justify-center hover:bg-surface-200 transition-colors"
              >
                {quantity === 1 ? <Trash2 size={14} className="text-red-400" /> : <Minus size={14} />}
              </button>
              <span className="font-bold w-5 text-center">{quantity}</span>
              <button
                onClick={() => updateQuantity(product.id, quantity + 1)}
                className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center hover:bg-brand-200 transition-colors"
              >
                <Plus size={14} />
              </button>
            </div>
            <span className="font-bold text-gray-900 text-sm w-20 text-right">
              {formatPrice(product.price * quantity)}
            </span>
          </div>
        ))}
      </div>

      {/* Delivery info */}
      <div className="bg-white rounded-2xl p-4 shadow-card border border-gray-100 space-y-3">
        <h3 className="font-semibold text-gray-900">Informations de livraison</h3>
        <Input
          label="Adresse de livraison"
          placeholder="Ex: 12 Rue Ibn Khaldoun, Sousse"
          value={deliveryAddress}
          onChange={e => setDeliveryAddress(e.target.value)}
          required
        />
        <Input
          label="Téléphone"
          type="tel"
          placeholder="+216 XX XXX XXX"
          value={deliveryPhone}
          onChange={e => setDeliveryPhone(e.target.value)}
          required
        />
        <Textarea
          label="Instructions (optionnel)"
          placeholder="Sonner à l'interphone, code : 1234..."
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />
      </div>

      {/* Summary */}
      <div className="bg-white rounded-2xl p-4 shadow-card border border-gray-100">
        <h3 className="font-semibold text-gray-900 mb-3">Récapitulatif</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-gray-600">
            <span>Sous-total</span>
            <span>{formatPrice(subtotal())}</span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Frais de livraison</span>
            <span>{formatPrice(deliveryFee)}</span>
          </div>
          <div className="border-t border-gray-100 pt-2 flex justify-between font-bold text-gray-900">
            <span>Total</span>
            <span className="text-brand-600">{formatPrice(total)}</span>
          </div>
        </div>
      </div>

      <Button onClick={handleCheckout} loading={loading} className="w-full" size="lg">
        <ShoppingBag size={20} />
        Commander — {formatPrice(total)}
      </Button>
    </div>
  )
}
