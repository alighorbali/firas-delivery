import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Star, Clock, Bike, Plus, Minus, ShoppingCart } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useCartStore } from '@/store/cartStore'
import { Button, Spinner, EmptyState, Modal } from '@/components/ui'
import { formatPrice } from '@/lib/utils'
import type { Restaurant, Product, Category } from '@/types'
import toast from 'react-hot-toast'

export function RestaurantPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [confirmModal, setConfirmModal] = useState<Product | null>(null)

  const { addItem, items, restaurantId, totalItems, subtotal } = useCartStore()

  useEffect(() => {
    if (id) fetchData(id)
  }, [id])

  async function fetchData(restaurantId: string) {
    setLoading(true)
    const [restRes, catRes, prodRes] = await Promise.all([
      supabase.from('restaurants').select('*').eq('id', restaurantId).single(),
      supabase.from('categories').select('*').eq('restaurant_id', restaurantId).order('sort_order'),
      supabase.from('products').select('*').eq('restaurant_id', restaurantId).eq('is_available', true).order('sort_order')
    ])
    setRestaurant(restRes.data as Restaurant)
    setCategories(catRes.data as Category[] || [])
    setProducts(prodRes.data as Product[] || [])
    setLoading(false)
  }

  function handleAddToCart(product: Product) {
    if (!restaurant) return
    if (restaurantId && restaurantId !== restaurant.id) {
      setConfirmModal(product)
      return
    }
    const result = addItem(product, restaurant.id, restaurant.name)
    if (result === 'added') toast.success(`${product.name} ajouté au panier`)
  }

  function getItemQty(productId: string) {
    return items.find(i => i.product.id === productId)?.quantity || 0
  }

  const productsByCategory = categories.map(cat => ({
    category: cat,
    products: products.filter(p => p.category_id === cat.id)
  }))
  const uncategorized = products.filter(p => !p.category_id)

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>
  if (!restaurant) return <EmptyState title="Restaurant introuvable" />

  return (
    <div className="space-y-4 -mx-4">
      {/* Header image */}
      <div className="relative h-48 bg-gradient-to-br from-brand-100 to-orange-100">
        {restaurant.cover_url
          ? <img src={restaurant.cover_url} alt={restaurant.name} className="w-full h-full object-cover" />
          : <div className="w-full h-full flex items-center justify-center text-7xl">🍽️</div>
        }
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-md"
        >
          <ArrowLeft size={20} />
        </button>
      </div>

      <div className="px-4 space-y-4">
        {/* Restaurant info */}
        <div>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold font-display text-gray-900">{restaurant.name}</h1>
              <p className="text-gray-500 mt-0.5">{restaurant.cuisine_type} • {restaurant.city}</p>
            </div>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${restaurant.is_open ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
              {restaurant.is_open ? '🟢 Ouvert' : '🔴 Fermé'}
            </span>
          </div>

          {restaurant.description && (
            <p className="text-sm text-gray-600 mt-2">{restaurant.description}</p>
          )}

          <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
            {restaurant.rating && (
              <span className="flex items-center gap-1">
                <Star size={14} className="fill-yellow-400 text-yellow-400" />
                <span className="font-semibold text-gray-700">{restaurant.rating.toFixed(1)}</span>
                <span>({restaurant.rating_count} avis)</span>
              </span>
            )}
            <span className="flex items-center gap-1"><Clock size={14} /> {restaurant.avg_prep_time} min</span>
            <span className="flex items-center gap-1"><Bike size={14} /> {formatPrice(restaurant.delivery_fee)}</span>
          </div>
        </div>

        {/* Menu */}
        {products.length === 0 ? (
          <EmptyState icon="🍽️" title="Menu en cours de préparation" description="Revenez bientôt !" />
        ) : (
          <div className="space-y-6">
            {productsByCategory.map(({ category, products: catProducts }) =>
              catProducts.length > 0 ? (
                <section key={category.id}>
                  <h2 className="font-bold text-gray-900 text-lg mb-3 sticky top-16 bg-surface-50 py-1">{category.name}</h2>
                  <div className="space-y-3">
                    {catProducts.map(product => (
                      <ProductCard key={product.id} product={product} qty={getItemQty(product.id)}
                        onAdd={() => handleAddToCart(product)}
                        onRemove={() => useCartStore.getState().updateQuantity(product.id, getItemQty(product.id) - 1)} />
                    ))}
                  </div>
                </section>
              ) : null
            )}
            {uncategorized.length > 0 && (
              <section>
                <h2 className="font-bold text-gray-900 text-lg mb-3">Menu</h2>
                <div className="space-y-3">
                  {uncategorized.map(product => (
                    <ProductCard key={product.id} product={product} qty={getItemQty(product.id)}
                      onAdd={() => handleAddToCart(product)}
                      onRemove={() => useCartStore.getState().updateQuantity(product.id, getItemQty(product.id) - 1)} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Floating cart button */}
        {totalItems() > 0 && restaurantId === restaurant.id && (
          <div className="fixed bottom-24 left-4 right-4 max-w-lg mx-auto z-30">
            <Button onClick={() => navigate('/cart')} className="w-full shadow-float" size="lg">
              <ShoppingCart size={20} />
              <span>Voir le panier • {totalItems()} articles</span>
              <span className="ml-auto">{formatPrice(subtotal())}</span>
            </Button>
          </div>
        )}
      </div>

      {/* Confirm clear cart modal */}
      <Modal open={!!confirmModal} onClose={() => setConfirmModal(null)} title="Nouveau restaurant ?">
        <p className="text-gray-600 text-sm mb-4">
          Votre panier contient des articles de <strong>{useCartStore.getState().restaurantName}</strong>.
          Voulez-vous vider le panier et commencer une nouvelle commande ?
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setConfirmModal(null)} className="flex-1">Annuler</Button>
          <Button variant="danger" className="flex-1" onClick={() => {
            useCartStore.getState().clearCart()
            if (confirmModal && restaurant) {
              addItem(confirmModal, restaurant.id, restaurant.name)
              toast.success(`${confirmModal.name} ajouté au panier`)
            }
            setConfirmModal(null)
          }}>
            Vider et ajouter
          </Button>
        </div>
      </Modal>
    </div>
  )
}

function ProductCard({ product, qty, onAdd, onRemove }: {
  product: Product; qty: number; onAdd: () => void; onRemove: () => void
}) {
  return (
    <div className="flex gap-3 bg-white rounded-2xl p-4 shadow-card border border-gray-100">
      {product.image_url ? (
        <img src={product.image_url} alt={product.name} className="w-20 h-20 rounded-xl object-cover flex-shrink-0" />
      ) : (
        <div className="w-20 h-20 rounded-xl bg-surface-100 flex items-center justify-center text-3xl flex-shrink-0">🍽️</div>
      )}
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-gray-900 text-sm">{product.name}</h4>
        {product.description && (
          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{product.description}</p>
        )}
        <div className="flex items-center justify-between mt-2">
          <span className="font-bold text-brand-600">{formatPrice(product.price)}</span>
          {qty === 0 ? (
            <button onClick={onAdd} className="w-8 h-8 bg-brand-500 text-white rounded-full flex items-center justify-center hover:bg-brand-600 transition-colors active:scale-95">
              <Plus size={18} />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button onClick={onRemove} className="w-8 h-8 bg-brand-100 text-brand-700 rounded-full flex items-center justify-center hover:bg-brand-200 transition-colors active:scale-95">
                <Minus size={16} />
              </button>
              <span className="font-bold text-gray-900 w-4 text-center">{qty}</span>
              <button onClick={onAdd} className="w-8 h-8 bg-brand-500 text-white rounded-full flex items-center justify-center hover:bg-brand-600 transition-colors active:scale-95">
                <Plus size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
