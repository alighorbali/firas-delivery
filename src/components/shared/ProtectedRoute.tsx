import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { Spinner } from '@/components/ui'

interface Props {
  children: React.ReactNode
  roles?: string[]
}

export function ProtectedRoute({ children, roles }: Props) {
  const { user, profile, loading } = useAuthStore()

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50">
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 bg-brand-500 rounded-2xl flex items-center justify-center text-2xl animate-bounce">🛵</div>
        <Spinner size="md" />
      </div>
    </div>
  )

  if (!user) return <Navigate to="/login" replace />

  if (profile?.is_banned) return (
    <div className="min-h-screen flex items-center justify-center p-6 text-center bg-surface-50">
      <div className="bg-white rounded-3xl p-8 shadow-float max-w-sm w-full">
        <div className="text-5xl mb-4">🚫</div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Compte suspendu</h2>
        <p className="text-gray-500 text-sm">Votre compte a été suspendu. Contactez l'administration.</p>
      </div>
    </div>
  )

  if (roles && profile && !roles.includes(profile.role)) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
