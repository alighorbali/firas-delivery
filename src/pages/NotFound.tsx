import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui'

export function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center p-6">
      <div className="text-center max-w-sm">
        <div className="text-8xl mb-4">🛵</div>
        <h1 className="text-3xl font-bold font-display text-gray-900 mb-2">Page introuvable</h1>
        <p className="text-gray-500 mb-6">Cette page n'existe pas ou a été déplacée.</p>
        <Button onClick={() => navigate('/')} size="lg" className="w-full">
          Retour à l'accueil
        </Button>
      </div>
    </div>
  )
}

export function ErrorPage({ error }: { error?: string }) {
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center p-6">
      <div className="text-center max-w-sm">
        <div className="text-8xl mb-4">⚠️</div>
        <h1 className="text-2xl font-bold font-display text-gray-900 mb-2">Une erreur est survenue</h1>
        {error && <p className="text-red-500 text-sm mb-4 bg-red-50 rounded-xl p-3">{error}</p>}
        <p className="text-gray-500 mb-6">Veuillez réessayer ou contacter le support.</p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => window.location.reload()} className="flex-1">Réessayer</Button>
          <Button onClick={() => navigate('/')} className="flex-1">Accueil</Button>
        </div>
      </div>
    </div>
  )
}
