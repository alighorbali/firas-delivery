import React, { useEffect, useState } from 'react'
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, UtensilsCrossed, ShoppingBag, LogOut, ToggleLeft, ToggleRight, Plus, Pencil, Trash2, Check, X, Clock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { Button, Card, Badge, Spinner, EmptyState, Modal, Input, Textarea, Select } from '@/components/ui'
import { formatPrice, formatRelative } from '@/lib/utils'
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/types'
import type { Restaurant, Product, Order, Category } from '@/types'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

// ── LAYOUT ────────────────────────────────────────────────────
export function RestaurantDashboard() {
  const location = useLocation()
  const navigate = useNavigate()
  const { profile, signOut } = useAuthStore()

  const nav = [
    { to: '/restaurant-dashboard',        icon: LayoutDashboard, label: 'Tableau de bord' },
    { to: '/restaurant-dashboard/menu',   icon: UtensilsCrossed, label: 'Menu' },
    { to: '/restaurant-dashboard/orders', icon: ShoppingBag,     label: 'Commandes' },
  ]

  return (
    <div className="min-h-screen bg-surface-50 flex">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex flex-col w-56 bg-white border-r border-gray-100 min-h-screen sticky top-0">
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-500 rounded-xl flex items-center justify-center text-lg">🛵</div>
            <span className="font-bold text-gray-900 text-sm">Firas Délivry</span>
          </div>
          <p className="text-xs text-gray-400 mt-1">Dashboard Restaurant</p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {nav.map(({ to, icon: Icon, label }) => (
            <Link key={to} to={to}
              className={cn('flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                location.pathname === to ? 'bg-brand-50 text-brand-700' : 'text-gray-600 hover:bg-surface-50'
              )}>
              <Icon size={18} /> {label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-gray-100">
          <button onClick={() => { signOut(); navigate('/login') }}
            className="flex items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded-xl w-full transition-colors">
            <LogOut size={16} /> Déconnexion
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 max-w-3xl mx-auto px-4 py-6">
        <Routes>
          <Route index element={<RestaurantOverview />} />
          <Route path="menu" element={<MenuManager />} />
          <Route path="orders" element={<OrderManager />} />
        </Routes>
      </main>

      {/* Bottom nav mobile */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 flex md:hidden z-40">
        {nav.map(({ to, icon: Icon, label }) => (
          <Link key={to} to={to} className={cn('flex-1 flex flex-col items-center gap-0.5 py-3 text-[10px] font-medium transition-colors',
            location.pathname === to ? 'text-brand-600' : 'text-gray-400')}>
            <Icon size={20} />
            {label.split(' ')[0]}
          </Link>
        ))}
      </nav>
    </div>
  )
}

// ── OVERVIEW ──────────────────────────────────────────────────
function RestaurantOverview() {
  const profile = useAuthStore(s => s.profile)
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [stats, setStats] = useState({ today: 0, total: 0, pending: 0, revenue: 0 })
  const [toggling, setToggling] = useState(false)

  useEffect(() => { fetchData() }, [profile])

  async function fetchData() {
    if (!profile) return
    const { data: rest } = await supabase.from('restaurants').select('*').eq('manager_id', profile.id).single()
    if (!rest) return
    setRestaurant(rest as Restaurant)

    const today = new Date().toISOString().split('T')[0]
    const { data: orders } = await supabase.from('orders').select('total, status, created_at').eq('restaurant_id', rest.id)

    const todayOrders = orders?.filter(o => o.created_at.startsWith(today)) || []
    setStats({
      today: todayOrders.length,
      total: orders?.length || 0,
      pending: orders?.filter(o => ['pending','confirmed','preparing'].includes(o.status)).length || 0,
      revenue: orders?.filter(o => o.status === 'delivered').reduce((s, o) => s + Number(o.total), 0) || 0
    })
  }

  async function toggleOpen() {
    if (!restaurant) return
    setToggling(true)
    await supabase.from('restaurants').update({ is_open: !restaurant.is_open }).eq('id', restaurant.id)
    setRestaurant(prev => prev ? { ...prev, is_open: !prev.is_open } : null)
    toast.success(restaurant.is_open ? 'Restaurant fermé' : 'Restaurant ouvert !')
    setToggling(false)
  }

  if (!restaurant) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display text-gray-900">{restaurant.name}</h1>
          <p className="text-gray-500 text-sm">{restaurant.cuisine_type} • {restaurant.city}</p>
        </div>
        <button onClick={toggleOpen} disabled={toggling}
          className={cn('flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all',
            restaurant.is_open ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-100 text-red-600 hover:bg-red-200'
          )}>
          {restaurant.is_open ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
          {restaurant.is_open ? 'Ouvert' : 'Fermé'}
        </button>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Commandes aujourd'hui", value: stats.today, icon: '📦' },
          { label: 'En attente', value: stats.pending, icon: '⏳', highlight: stats.pending > 0 },
          { label: 'Total commandes', value: stats.total, icon: '📊' },
          { label: 'Revenus livrés', value: formatPrice(stats.revenue), icon: '💰' },
        ].map(({ label, value, icon, highlight }) => (
          <div key={label} className={cn('bg-white rounded-2xl p-4 shadow-card border', highlight ? 'border-brand-200' : 'border-gray-100')}>
            <div className="text-2xl mb-1">{icon}</div>
            <p className="text-xs text-gray-500">{label}</p>
            <p className={cn('text-xl font-bold mt-0.5', highlight ? 'text-brand-600' : 'text-gray-900')}>{value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── MENU MANAGER ──────────────────────────────────────────────
function MenuManager() {
  const profile = useAuthStore(s => s.profile)
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editProduct, setEditProduct] = useState<Product | null>(null)
  const [form, setForm] = useState({ name: '', description: '', price: '', category_id: '', image_url: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => { fetchData() }, [profile])

  async function fetchData() {
    if (!profile) return
    setLoading(true)
    const { data: rest } = await supabase.from('restaurants').select('id').eq('manager_id', profile.id).single()
    if (!rest) { setLoading(false); return }
    setRestaurantId(rest.id)

    const [catRes, prodRes] = await Promise.all([
      supabase.from('categories').select('*').eq('restaurant_id', rest.id).order('sort_order'),
      supabase.from('products').select('*').eq('restaurant_id', rest.id).order('sort_order')
    ])
    setCategories(catRes.data as Category[] || [])
    setProducts(prodRes.data as Product[] || [])
    setLoading(false)
  }

  function openAdd() {
    setEditProduct(null)
    setForm({ name: '', description: '', price: '', category_id: '', image_url: '' })
    setShowModal(true)
  }

  function openEdit(p: Product) {
    setEditProduct(p)
    setForm({ name: p.name, description: p.description || '', price: String(p.price), category_id: p.category_id || '', image_url: p.image_url || '' })
    setShowModal(true)
  }

  async function handleSave() {
    if (!form.name || !form.price || !restaurantId) { toast.error('Nom et prix requis'); return }
    setSaving(true)
    const payload = {
      restaurant_id: restaurantId,
      name: form.name,
      description: form.description || null,
      price: parseFloat(form.price),
      category_id: form.category_id || null,
      image_url: form.image_url || null,
    }
    if (editProduct) {
      await supabase.from('products').update(payload).eq('id', editProduct.id)
      toast.success('Produit mis à jour')
    } else {
      await supabase.from('products').insert(payload)
      toast.success('Produit ajouté')
    }
    setShowModal(false)
    await fetchData()
    setSaving(false)
  }

  async function toggleAvailable(product: Product) {
    await supabase.from('products').update({ is_available: !product.is_available }).eq('id', product.id)
    setProducts(prev => prev.map(p => p.id === product.id ? { ...p, is_available: !p.is_available } : p))
  }

  async function deleteProduct(id: string) {
    if (!confirm('Supprimer ce produit ?')) return
    await supabase.from('products').delete().eq('id', id)
    setProducts(prev => prev.filter(p => p.id !== id))
    toast.success('Produit supprimé')
  }

  const catOptions = [
    { value: '', label: 'Sans catégorie' },
    ...categories.map(c => ({ value: c.id, label: c.name }))
  ]

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold font-display">Gestion du menu</h1>
        <Button onClick={openAdd} size="sm"><Plus size={16} /> Ajouter</Button>
      </div>

      {products.length === 0 ? (
        <EmptyState icon="🍽️" title="Aucun produit" description="Ajoutez votre premier plat"
          action={<Button onClick={openAdd}>Ajouter un plat</Button>} />
      ) : (
        <div className="space-y-2">
          {products.map(product => (
            <div key={product.id} className="flex items-center gap-3 bg-white rounded-2xl p-4 shadow-card border border-gray-100">
              {product.image_url
                ? <img src={product.image_url} alt={product.name} className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />
                : <div className="w-14 h-14 rounded-xl bg-surface-100 flex items-center justify-center text-2xl flex-shrink-0">🍽️</div>
              }
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 text-sm">{product.name}</p>
                <p className="text-brand-600 font-bold text-sm">{formatPrice(product.price)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleAvailable(product)}
                  className={cn('text-xs px-2 py-1 rounded-full font-medium transition-colors',
                    product.is_available ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                  {product.is_available ? 'Dispo' : 'Indispo'}
                </button>
                <button onClick={() => openEdit(product)} className="p-2 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors">
                  <Pencil size={15} />
                </button>
                <button onClick={() => deleteProduct(product.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editProduct ? 'Modifier le plat' : 'Nouveau plat'}>
        <div className="space-y-3">
          <Input label="Nom du plat *" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Pizza Margherita" />
          <Textarea label="Description" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Ingrédients, allergènes..." />
          <Input label="Prix (DT) *" type="number" step="0.001" value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value }))} placeholder="12.500" />
          <Select label="Catégorie" options={catOptions} value={form.category_id} onChange={e => setForm(p => ({ ...p, category_id: e.target.value }))} />
          <Input label="URL image" value={form.image_url} onChange={e => setForm(p => ({ ...p, image_url: e.target.value }))} placeholder="https://..." />
          <Button onClick={handleSave} loading={saving} className="w-full">
            {editProduct ? 'Mettre à jour' : 'Ajouter au menu'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

// ── ORDER MANAGER ─────────────────────────────────────────────
function OrderManager() {
  const profile = useAuthStore(s => s.profile)
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('active')

  useEffect(() => { fetchData() }, [profile])

  async function fetchData() {
    if (!profile) return
    setLoading(true)
    const { data: rest } = await supabase.from('restaurants').select('id').eq('manager_id', profile.id).single()
    if (!rest) { setLoading(false); return }
    setRestaurantId(rest.id)

    const { data } = await supabase
      .from('orders')
      .select('*, profiles(full_name, phone), order_items(*)')
      .eq('restaurant_id', rest.id)
      .order('created_at', { ascending: false })

    setOrders(data as Order[] || [])
    setLoading(false)

    // Realtime
    const channel = supabase.channel(`restaurant-orders-${rest.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${rest.id}` },
        () => fetchData())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }

  async function updateStatus(orderId: string, status: string) {
    await supabase.from('orders').update({ status }).eq('id', orderId)
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: status as any } : o))
    toast.success(`Statut mis à jour : ${ORDER_STATUS_LABELS[status as keyof typeof ORDER_STATUS_LABELS]}`)
  }

  const NEXT_STATUS: Record<string, string> = {
    pending: 'confirmed', confirmed: 'preparing', preparing: 'ready', ready: 'delivering', delivering: 'delivered'
  }
  const NEXT_LABEL: Record<string, string> = {
    pending: 'Confirmer', confirmed: 'Commencer prep.', preparing: 'Prêt', ready: 'En livraison', delivering: 'Livré'
  }

  const filtered = orders.filter(o => {
    if (filter === 'active') return !['delivered', 'cancelled'].includes(o.status)
    if (filter === 'done') return ['delivered', 'cancelled'].includes(o.status)
    return true
  })

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold font-display">Commandes</h1>
        {orders.filter(o => o.status === 'pending').length > 0 && (
          <span className="bg-brand-500 text-white text-xs font-bold px-2.5 py-1 rounded-full animate-pulse">
            {orders.filter(o => o.status === 'pending').length} nouvelles
          </span>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {[{ key: 'active', label: 'En cours' }, { key: 'done', label: 'Terminées' }, { key: 'all', label: 'Tout' }].map(tab => (
          <button key={tab.key} onClick={() => setFilter(tab.key)}
            className={cn('px-4 py-1.5 rounded-full text-sm font-medium transition-colors',
              filter === tab.key ? 'bg-brand-500 text-white' : 'bg-white text-gray-600 border border-gray-200')}>
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="📭" title="Aucune commande" description="Les commandes apparaîtront ici en temps réel" />
      ) : (
        <div className="space-y-3">
          {filtered.map(order => {
            const client = (order as any).profiles
            const items = order.order_items || []
            const nextStatus = NEXT_STATUS[order.status]

            return (
              <div key={order.id} className={cn('bg-white rounded-2xl p-4 shadow-card border',
                order.status === 'pending' ? 'border-brand-300' : 'border-gray-100')}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900 text-sm">#{order.id.slice(-6).toUpperCase()}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ORDER_STATUS_COLORS[order.status]}`}>
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{formatRelative(order.created_at)}</p>
                  </div>
                  <span className="font-bold text-brand-600">{formatPrice(order.total)}</span>
                </div>

                {/* Client */}
                <div className="text-sm text-gray-600 mb-2">
                  <p>👤 {client?.full_name || 'Client'}</p>
                  {client?.phone && <p>📞 {client.phone}</p>}
                  <p>📍 {order.delivery_address}</p>
                </div>

                {/* Items summary */}
                <div className="text-xs text-gray-500 mb-3 bg-surface-50 rounded-xl p-2">
                  {items.map((item: any) => (
                    <span key={item.id} className="mr-2">{item.quantity}× {item.name}</span>
                  ))}
                </div>

                {order.notes && <p className="text-xs text-gray-400 mb-2">📝 {order.notes}</p>}

                {/* Actions */}
                {nextStatus && (
                  <div className="flex gap-2">
                    <Button onClick={() => updateStatus(order.id, nextStatus)} className="flex-1" size="sm">
                      <Check size={14} /> {NEXT_LABEL[order.status]}
                    </Button>
                    {order.status === 'pending' && (
                      <Button variant="danger" size="sm" onClick={() => updateStatus(order.id, 'cancelled')}>
                        <X size={14} /> Refuser
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
