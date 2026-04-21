import React, { useEffect, useState } from 'react'
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Store, Users, ShoppingBag, LogOut, Plus, Pencil, Ban, CheckCircle, ChevronDown } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { Button, Card, Spinner, EmptyState, Modal, Input, Select } from '@/components/ui'
import { formatPrice, formatDate, getInitials } from '@/lib/utils'
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/types'
import type { Restaurant, Profile, Order } from '@/types'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

// ── LAYOUT ────────────────────────────────────────────────────
export function AdminDashboard() {
  const location = useLocation()
  const navigate = useNavigate()
  const { signOut } = useAuthStore()

  const nav = [
    { to: '/admin',             icon: LayoutDashboard, label: 'Vue globale' },
    { to: '/admin/restaurants', icon: Store,            label: 'Restaurants' },
    { to: '/admin/users',       icon: Users,            label: 'Utilisateurs' },
    { to: '/admin/orders',      icon: ShoppingBag,      label: 'Commandes' },
  ]

  return (
    <div className="min-h-screen bg-surface-50 flex">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-60 bg-gray-900 min-h-screen sticky top-0">
        <div className="p-5 border-b border-gray-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-500 rounded-xl flex items-center justify-center text-lg">🛵</div>
            <div>
              <p className="font-bold text-white text-sm">Firas Délivry</p>
              <p className="text-gray-500 text-xs">Super Admin</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {nav.map(({ to, icon: Icon, label }) => (
            <Link key={to} to={to}
              className={cn('flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                location.pathname === to ? 'bg-brand-500 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800')}>
              <Icon size={18} /> {label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-gray-800">
          <button onClick={() => { signOut(); navigate('/login') }}
            className="flex items-center gap-2 px-3 py-2 text-sm text-gray-400 hover:text-red-400 hover:bg-gray-800 rounded-xl w-full transition-colors">
            <LogOut size={16} /> Déconnexion
          </button>
        </div>
      </aside>

      <main className="flex-1 max-w-5xl mx-auto px-4 py-6 pb-24 md:pb-6">
        <Routes>
          <Route index element={<AdminOverview />} />
          <Route path="restaurants" element={<AdminRestaurants />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="orders" element={<AdminOrders />} />
        </Routes>
      </main>

      {/* Mobile nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 flex md:hidden z-40">
        {nav.map(({ to, icon: Icon, label }) => (
          <Link key={to} to={to} className={cn('flex-1 flex flex-col items-center gap-0.5 py-3 text-[10px] font-medium transition-colors',
            location.pathname === to ? 'text-brand-400' : 'text-gray-500')}>
            <Icon size={20} />
            {label.split(' ')[0]}
          </Link>
        ))}
      </nav>
    </div>
  )
}

// ── OVERVIEW ──────────────────────────────────────────────────
function AdminOverview() {
  const [stats, setStats] = useState({ users: 0, restaurants: 0, orders: 0, revenue: 0, pending: 0 })
  const [recentOrders, setRecentOrders] = useState<Order[]>([])

  useEffect(() => {
    async function fetchStats() {
      const [usersRes, restRes, ordersRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact' }),
        supabase.from('restaurants').select('id', { count: 'exact' }).eq('status', 'active'),
        supabase.from('orders').select('total, status').order('created_at', { ascending: false })
      ])

      const orders = ordersRes.data || []
      setStats({
        users: usersRes.count || 0,
        restaurants: restRes.count || 0,
        orders: orders.length,
        revenue: orders.filter(o => o.status === 'delivered').reduce((s, o) => s + Number(o.total), 0),
        pending: orders.filter(o => o.status === 'pending').length
      })
    }

    async function fetchRecent() {
      const { data } = await supabase.from('orders')
        .select('*, restaurants(name), profiles(full_name)')
        .order('created_at', { ascending: false })
        .limit(10)
      setRecentOrders(data as Order[] || [])
    }

    fetchStats()
    fetchRecent()
  }, [])

  const KPI = [
    { label: 'Utilisateurs', value: stats.users, icon: '👥', color: 'text-blue-600' },
    { label: 'Restaurants actifs', value: stats.restaurants, icon: '🍽️', color: 'text-green-600' },
    { label: 'Total commandes', value: stats.orders, icon: '📦', color: 'text-purple-600' },
    { label: 'En attente', value: stats.pending, icon: '⏳', color: 'text-orange-600' },
    { label: 'Revenus totaux', value: formatPrice(stats.revenue), icon: '💰', color: 'text-brand-600' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold font-display">Vue globale</h1>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {KPI.map(({ label, value, icon, color }) => (
          <div key={label} className="bg-white rounded-2xl p-4 shadow-card border border-gray-100">
            <div className="text-2xl mb-1">{icon}</div>
            <p className="text-xs text-gray-500">{label}</p>
            <p className={cn('text-xl font-bold mt-0.5', color)}>{value}</p>
          </div>
        ))}
      </div>

      <div>
        <h2 className="font-semibold text-gray-900 mb-3">Dernières commandes</h2>
        <div className="space-y-2">
          {recentOrders.map(order => (
            <div key={order.id} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 shadow-card border border-gray-100">
              <div>
                <p className="text-sm font-medium text-gray-900">#{order.id.slice(-6).toUpperCase()} — {(order as any).restaurants?.name}</p>
                <p className="text-xs text-gray-400">{(order as any).profiles?.full_name} • {formatDate(order.created_at)}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ORDER_STATUS_COLORS[order.status]}`}>
                  {ORDER_STATUS_LABELS[order.status]}
                </span>
                <span className="font-bold text-sm text-gray-900">{formatPrice(order.total)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── RESTAURANTS ───────────────────────────────────────────────
function AdminRestaurants() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editRest, setEditRest] = useState<Restaurant | null>(null)
  const [form, setForm] = useState({ name: '', cuisine_type: '', address: '', city: 'Sousse', phone: '', delivery_fee: '3', min_order: '10', manager_id: '' })
  const [saving, setSaving] = useState(false)

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [field]: e.target.value }))

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    setLoading(true)
    const [restRes, usersRes] = await Promise.all([
      supabase.from('restaurants').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').in('role', ['restaurateur', 'super_admin'])
    ])
    setRestaurants(restRes.data as Restaurant[] || [])
    setUsers(usersRes.data as Profile[] || [])
    setLoading(false)
  }

  function openAdd() {
    setEditRest(null)
    setForm({ name: '', cuisine_type: '', address: '', city: 'Sousse', phone: '', delivery_fee: '3', min_order: '10', manager_id: '' })
    setShowModal(true)
  }

  function openEdit(r: Restaurant) {
    setEditRest(r)
    setForm({ name: r.name, cuisine_type: r.cuisine_type || '', address: r.address, city: r.city, phone: r.phone || '', delivery_fee: String(r.delivery_fee), min_order: String(r.min_order), manager_id: r.manager_id || '' })
    setShowModal(true)
  }

  async function handleSave() {
    if (!form.name || !form.address) { toast.error('Nom et adresse requis'); return }
    setSaving(true)
    const payload = { name: form.name, cuisine_type: form.cuisine_type || null, address: form.address, city: form.city, phone: form.phone || null, delivery_fee: parseFloat(form.delivery_fee), min_order: parseFloat(form.min_order), manager_id: form.manager_id || null }

    if (editRest) {
      await supabase.from('restaurants').update(payload).eq('id', editRest.id)
      toast.success('Restaurant mis à jour')
    } else {
      await supabase.from('restaurants').insert({ ...payload, status: 'active' })
      toast.success('Restaurant créé')
    }
    setShowModal(false)
    await fetchData()
    setSaving(false)
  }

  async function toggleStatus(r: Restaurant) {
    const newStatus = r.status === 'active' ? 'suspended' : 'active'
    await supabase.from('restaurants').update({ status: newStatus }).eq('id', r.id)
    setRestaurants(prev => prev.map(x => x.id === r.id ? { ...x, status: newStatus } : x))
    toast.success(newStatus === 'active' ? 'Restaurant activé' : 'Restaurant suspendu')
  }

  const managerOptions = [
    { value: '', label: 'Aucun manager' },
    ...users.map(u => ({ value: u.id, label: u.full_name || u.id.slice(0, 8) }))
  ]

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold font-display">Restaurants</h1>
        <Button onClick={openAdd} size="sm"><Plus size={16} /> Nouveau</Button>
      </div>

      <div className="space-y-3">
        {restaurants.map(r => (
          <div key={r.id} className="bg-white rounded-2xl p-4 shadow-card border border-gray-100">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-gray-900">{r.name}</p>
                <p className="text-xs text-gray-500">{r.cuisine_type} • {r.city}</p>
                <p className="text-xs text-gray-400 mt-0.5">{r.address}</p>
                {r.manager_id && (
                  <p className="text-xs text-blue-600 mt-0.5">
                    Manager : {users.find(u => u.id === r.manager_id)?.full_name || r.manager_id.slice(0, 8)}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium',
                  r.status === 'active' ? 'bg-green-100 text-green-700' :
                  r.status === 'suspended' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-700')}>
                  {r.status === 'active' ? 'Actif' : r.status === 'suspended' ? 'Suspendu' : 'En attente'}
                </span>
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <Button variant="outline" size="sm" onClick={() => openEdit(r)} className="flex-1">
                <Pencil size={14} /> Modifier
              </Button>
              <Button variant={r.status === 'active' ? 'danger' : 'secondary'} size="sm" onClick={() => toggleStatus(r)} className="flex-1">
                {r.status === 'active' ? <><Ban size={14} /> Suspendre</> : <><CheckCircle size={14} /> Activer</>}
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editRest ? 'Modifier le restaurant' : 'Nouveau restaurant'}>
        <div className="space-y-3">
          <Input label="Nom *" value={form.name} onChange={set('name')} placeholder="Pizza Palace Sousse" />
          <Input label="Type de cuisine" value={form.cuisine_type} onChange={set('cuisine_type')} placeholder="Italienne, Fast-Food..." />
          <Input label="Adresse *" value={form.address} onChange={set('address')} placeholder="Av. Bourguiba, Sousse" />
          <Input label="Ville" value={form.city} onChange={set('city')} />
          <Input label="Téléphone" value={form.phone} onChange={set('phone')} placeholder="+216 73 XXX XXX" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Frais livraison (DT)" type="number" step="0.5" value={form.delivery_fee} onChange={set('delivery_fee')} />
            <Input label="Commande min. (DT)" type="number" step="0.5" value={form.min_order} onChange={set('min_order')} />
          </div>
          <Select label="Manager" options={managerOptions} value={form.manager_id}
            onChange={e => setForm(p => ({ ...p, manager_id: e.target.value }))} />
          <Button onClick={handleSave} loading={saving} className="w-full">
            {editRest ? 'Mettre à jour' : 'Créer le restaurant'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

// ── USERS ─────────────────────────────────────────────────────
function AdminUsers() {
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    async function fetch() {
      setLoading(true)
      const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
      setUsers(data as Profile[] || [])
      setLoading(false)
    }
    fetch()
  }, [])

  async function changeRole(userId: string, role: string) {
    await supabase.from('profiles').update({ role }).eq('id', userId)
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: role as any } : u))
    toast.success('Rôle modifié')
  }

  async function toggleBan(user: Profile) {
    await supabase.from('profiles').update({ is_banned: !user.is_banned }).eq('id', user.id)
    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_banned: !u.is_banned } : u))
    toast.success(user.is_banned ? 'Compte réactivé' : 'Compte banni')
  }

  const filtered = users.filter(u =>
    !search || u.full_name.toLowerCase().includes(search.toLowerCase()) || u.phone?.includes(search)
  )

  const ROLES = ['client', 'restaurateur', 'super_admin']
  const ROLE_LABEL: Record<string, string> = { client: 'Client', restaurateur: 'Restaurateur', super_admin: 'Admin' }

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold font-display">Utilisateurs ({users.length})</h1>

      <input
        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400"
        placeholder="Rechercher par nom ou téléphone..."
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      <div className="space-y-2">
        {filtered.map(user => (
          <div key={user.id} className={cn('bg-white rounded-2xl p-4 shadow-card border', user.is_banned ? 'border-red-200 opacity-75' : 'border-gray-100')}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-brand-100 rounded-2xl flex items-center justify-center font-bold text-brand-700 text-sm flex-shrink-0">
                {getInitials(user.full_name || 'U')}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-gray-900 text-sm">{user.full_name || 'Sans nom'}</p>
                  {user.is_banned && <span className="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full">Banni</span>}
                </div>
                <p className="text-xs text-gray-400">{user.phone || 'Pas de téléphone'} • {formatDate(user.created_at)}</p>
              </div>

              {/* Role selector */}
              <select
                value={user.role}
                onChange={e => changeRole(user.id, e.target.value)}
                className="text-xs border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-brand-400"
              >
                {ROLES.map(r => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>

              <button onClick={() => toggleBan(user)}
                className={cn('p-2 rounded-lg transition-colors text-sm',
                  user.is_banned ? 'text-green-600 hover:bg-green-50' : 'text-red-400 hover:bg-red-50')}>
                {user.is_banned ? <CheckCircle size={16} /> : <Ban size={16} />}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── ORDERS (Admin) ────────────────────────────────────────────
function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    async function fetch() {
      setLoading(true)
      const { data } = await supabase
        .from('orders')
        .select('*, restaurants(name), profiles(full_name)')
        .order('created_at', { ascending: false })
        .limit(100)
      setOrders(data as Order[] || [])
      setLoading(false)
    }
    fetch()
  }, [])

  const filtered = statusFilter === 'all' ? orders : orders.filter(o => o.status === statusFilter)

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold font-display">Toutes les commandes</h1>

      <div className="flex gap-2 flex-wrap">
        {['all', 'pending', 'preparing', 'delivering', 'delivered', 'cancelled'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={cn('px-3 py-1 rounded-full text-xs font-medium transition-colors',
              statusFilter === s ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 border border-gray-200')}>
            {s === 'all' ? 'Toutes' : ORDER_STATUS_LABELS[s as keyof typeof ORDER_STATUS_LABELS]}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map(order => (
          <div key={order.id} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 shadow-card border border-gray-100">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-gray-900">#{order.id.slice(-6).toUpperCase()}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ORDER_STATUS_COLORS[order.status]}`}>
                  {ORDER_STATUS_LABELS[order.status]}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5 truncate">
                {(order as any).profiles?.full_name} → {(order as any).restaurants?.name}
              </p>
              <p className="text-xs text-gray-400">{formatDate(order.created_at)}</p>
            </div>
            <span className="font-bold text-gray-900 text-sm ml-3">{formatPrice(order.total)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
