import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { Spinner } from '@/components/ui'
import { ClientLayout } from '@/components/client/ClientLayout'
import { LoginPage, RegisterPage } from '@/pages/Auth'
import { HomePage }        from '@/pages/client/Home'
import { RestaurantPage }  from '@/pages/client/Restaurant'
import { CartPage }        from '@/pages/client/Cart'
import { OrdersPage }      from '@/pages/client/Orders'
import { OrderDetailPage } from '@/pages/client/OrderDetail'
import { ProfilePage }     from '@/pages/client/Profile'
import { RestaurantDashboard } from '@/pages/restaurant/Dashboard'
import { AdminDashboard }      from '@/pages/admin/Dashboard'
import { NotFoundPage } from '@/pages/NotFound'

function RequireAuth({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { user, profile, loading } = useAuthStore()
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-14 h-14 bg-brand-500 rounded-2xl flex items-center justify-center text-3xl shadow-lg animate-bounce">🛵</div>
        <Spinner size="md" />
        <p className="text-sm text-gray-400 font-medium">Firas Délivry</p>
      </div>
    </div>
  )
  if (!user) return <Navigate to={`/login`} replace />
  if (profile?.is_banned) return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-surface-50">
      <div className="bg-white rounded-3xl p-8 shadow-float text-center max-w-sm w-full">
        <div className="text-5xl mb-4">🚫</div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Compte suspendu</h2>
        <p className="text-gray-500 text-sm">Contactez l'administration Firas Délivry.</p>
      </div>
    </div>
  )
  if (roles && profile && !roles.includes(profile.role)) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  const initialize = useAuthStore(s => s.initialize)
  useEffect(() => { initialize() }, [initialize])

  return (
    <BrowserRouter>
      <Toaster position="top-center" gutter={8} toastOptions={{
        duration: 3000,
        style: { borderRadius: '12px', fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif', fontSize: '14px', fontWeight: '500', boxShadow: '0 8px 30px rgb(0 0 0 / 0.12)' },
        success: { iconTheme: { primary: '#FF4500', secondary: '#fff' } },
        error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
      }} />
      <Routes>
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<RequireAuth><ClientLayout /></RequireAuth>}>
          <Route path="/"               element={<HomePage />} />
          <Route path="/restaurant/:id" element={<RestaurantPage />} />
          <Route path="/cart"           element={<CartPage />} />
          <Route path="/orders"         element={<OrdersPage />} />
          <Route path="/orders/:id"     element={<OrderDetailPage />} />
          <Route path="/profile"        element={<ProfilePage />} />
        </Route>
        <Route path="/restaurant-dashboard/*" element={<RequireAuth roles={['restaurateur','super_admin']}><RestaurantDashboard /></RequireAuth>} />
        <Route path="/admin/*"                element={<RequireAuth roles={['super_admin']}><AdminDashboard /></RequireAuth>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
