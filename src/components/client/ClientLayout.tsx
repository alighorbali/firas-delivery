import React from 'react'
import { Link, useLocation, Outlet } from 'react-router-dom'
import { ShoppingCart, Home, ClipboardList, User } from 'lucide-react'
import { useCartStore } from '@/store/cartStore'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/lib/utils'

export function ClientLayout() {
  const location = useLocation()
  const totalItems = useCartStore(s => s.totalItems())
  const profile = useAuthStore(s => s.profile)

  const navItems = [
    { to: '/',          icon: Home,          label: 'Accueil' },
    { to: '/orders',    icon: ClipboardList, label: 'Commandes' },
    { to: '/cart',      icon: ShoppingCart,  label: 'Panier', badge: totalItems },
    { to: '/profile',   icon: User,          label: 'Profil' },
  ]

  return (
    <div className="min-h-screen bg-surface-50 pb-20">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-500 rounded-xl flex items-center justify-center">
              <span className="text-lg">🛵</span>
            </div>
            <span className="font-bold text-gray-900 font-display">Firas Délivry</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 hidden sm:block">📍 Sousse</span>
            <div className="w-8 h-8 bg-brand-100 rounded-full flex items-center justify-center text-xs font-bold text-brand-700">
              {profile?.full_name?.[0]?.toUpperCase() || 'U'}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-lg mx-auto px-4 py-4">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 safe-bottom">
        <div className="max-w-lg mx-auto flex">
          {navItems.map(({ to, icon: Icon, label, badge }) => {
            const active = location.pathname === to
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  'flex-1 flex flex-col items-center gap-0.5 py-3 px-2 transition-colors relative',
                  active ? 'text-brand-500' : 'text-gray-400 hover:text-gray-600'
                )}
              >
                <div className="relative">
                  <Icon size={22} strokeWidth={active ? 2.5 : 2} />
                  {badge !== undefined && badge > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-brand-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {badge > 9 ? '9+' : badge}
                    </span>
                  )}
                </div>
                <span className={cn('text-[10px] font-medium', active && 'font-semibold')}>{label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
