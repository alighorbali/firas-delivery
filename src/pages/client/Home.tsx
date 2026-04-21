import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Star, Clock, Bike, ChevronRight } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { Card, Spinner, EmptyState, Input } from '@/components/ui'
import { formatPrice } from '@/lib/utils'
import type { Restaurant } from '@/types'

const CUISINE_TYPES = ['Tout', 'Italienne', 'Fast-Food', 'Tunisienne', 'Japonaise', 'Café', 'Grillades']

export function HomePage() {
  const navigate = useNavigate()
  const profile = useAuthStore(s => s.profile)
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [cuisine, setCuisine] = useState('Tout')

  useEffect(() => {
    fetchRestaurants()
  }, [])

  async function fetchRestaurants() {
    setLoading(true)
    const { data } = await supabase
      .from('restaurants')
      .select('*')
      .eq('status', 'active')
      .order('is_open', { ascending: false })
      .order('rating', { ascending: false })
    setRestaurants(data as Restaurant[] || [])
    setLoading(false)
  }

  const filtered = restaurants.filter(r => {
    const matchSearch = !search || r.name.toLowerCase().includes(search.toLowerCase()) || r.cuisine_type?.toLowerCase().includes(search.toLowerCase())
    const matchCuisine = cuisine === 'Tout' || r.cuisine_type === cuisine
    return matchSearch && matchCuisine
  })

  const openRestaurants = filtered.filter(r => r.is_open)
  const closedRestaurants = filtered.filter(r => !r.is_open)

  return (
    <div className="space-y-5">
      {/* Hero greeting */}
      <div className="bg-gradient-to-r from-brand-500 to-brand-600 rounded-2xl p-5 text-white">
        <p className="text-brand-100 text-sm">Bonjour 👋</p>
        <h2 className="text-xl font-bold font-display mt-0.5">
          {profile?.full_name?.split(' ')[0] || 'Bienvenue'} !
        </h2>
        <p className="text-brand-100 text-sm mt-1">📍 Livraison dans tout Sousse</p>
      </div>

      {/* Search */}
      <Input
        placeholder="Rechercher un restaurant ou une cuisine..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        icon={<Search size={16} />}
      />

      {/* Cuisine filter pills */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        {CUISINE_TYPES.map(type => (
          <button
            key={type}
            onClick={() => setCuisine(type)}
            className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              cuisine === type
                ? 'bg-brand-500 text-white shadow-sm'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-brand-300'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon="🍽️" title="Aucun restaurant trouvé" description="Essayez un autre terme de recherche" />
      ) : (
        <>
          {/* Open restaurants */}
          {openRestaurants.length > 0 && (
            <section>
              <h3 className="font-semibold text-gray-900 mb-3">Ouverts maintenant 🟢</h3>
              <div className="space-y-3">
                {openRestaurants.map(r => <RestaurantCard key={r.id} restaurant={r} />)}
              </div>
            </section>
          )}

          {/* Closed restaurants */}
          {closedRestaurants.length > 0 && (
            <section>
              <h3 className="font-semibold text-gray-500 mb-3 text-sm">Fermés en ce moment</h3>
              <div className="space-y-3 opacity-60">
                {closedRestaurants.map(r => <RestaurantCard key={r.id} restaurant={r} closed />)}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}

function RestaurantCard({ restaurant: r, closed }: { restaurant: Restaurant; closed?: boolean }) {
  const navigate = useNavigate()

  return (
    <Card hover onClick={() => !closed && navigate(`/restaurant/${r.id}`)} className={closed ? 'cursor-not-allowed' : ''}>
      {/* Cover image placeholder */}
      <div className="h-36 bg-gradient-to-br from-brand-100 to-orange-50 rounded-t-2xl relative overflow-hidden">
        {r.cover_url ? (
          <img src={r.cover_url} alt={r.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl">
            {getCuisineEmoji(r.cuisine_type)}
          </div>
        )}
        {closed && (
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
            <span className="bg-white/90 text-gray-700 text-xs font-semibold px-3 py-1.5 rounded-full">Fermé</span>
          </div>
        )}
        {r.logo_url && (
          <div className="absolute bottom-3 left-3 w-12 h-12 bg-white rounded-xl shadow-md overflow-hidden">
            <img src={r.logo_url} alt="" className="w-full h-full object-cover" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-semibold text-gray-900">{r.name}</h3>
            <p className="text-sm text-gray-500 mt-0.5">{r.cuisine_type} • {r.city}</p>
          </div>
          <ChevronRight size={18} className="text-gray-300 mt-0.5" />
        </div>

        <div className="flex items-center gap-3 mt-3 text-xs text-gray-500">
          {r.rating && (
            <span className="flex items-center gap-1">
              <Star size={12} className="fill-yellow-400 text-yellow-400" />
              <span className="font-medium text-gray-700">{r.rating.toFixed(1)}</span>
              <span>({r.rating_count})</span>
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock size={12} />
            {r.avg_prep_time} min
          </span>
          <span className="flex items-center gap-1">
            <Bike size={12} />
            {r.delivery_fee === 0 ? 'Gratuit' : formatPrice(r.delivery_fee)}
          </span>
          <span className="text-gray-400">Min. {formatPrice(r.min_order)}</span>
        </div>
      </div>
    </Card>
  )
}

function getCuisineEmoji(type: string | null): string {
  const map: Record<string, string> = {
    'Italienne': '🍕', 'Fast-Food': '🍔', 'Tunisienne': '🫕',
    'Japonaise': '🍱', 'Café': '☕', 'Grillades': '🥩'
  }
  return map[type || ''] || '🍽️'
}
