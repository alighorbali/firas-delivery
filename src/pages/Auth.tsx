import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { Button, Input } from '@/components/ui'
import toast from 'react-hot-toast'

// ── LOGIN ─────────────────────────────────────────────────────
export function LoginPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const redirectTo = searchParams.get('redirect') || '/'

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      toast.error(error.message === 'Invalid login credentials'
        ? 'Email ou mot de passe incorrect'
        : error.message
      )
    } else {
      toast.success('Connecté avec succès !')
      navigate(redirectTo)
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 to-orange-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-float w-full max-w-sm p-8">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-brand-500 rounded-2xl mb-4 shadow-lg">
            <span className="text-3xl">🛵</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 font-display">Firas Délivry</h1>
          <p className="text-gray-500 text-sm mt-1">Livraison dans tout Sousse</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <Input
            label="Adresse email"
            type="email"
            placeholder="vous@email.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
          <Input
            label="Mot de passe"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />

          <Button type="submit" loading={loading} className="w-full" size="lg">
            Se connecter
          </Button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Pas encore de compte ?{' '}
          <Link to="/register" className="text-brand-600 font-medium hover:underline">
            S'inscrire
          </Link>
        </p>
      </div>
    </div>
  )
}

// ── REGISTER ──────────────────────────────────────────────────
export function RegisterPage() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: ''
  })
  const [loading, setLoading] = useState(false)

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFormData(prev => ({ ...prev, [field]: e.target.value }))

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()

    if (formData.password !== formData.confirm_password) {
      toast.error('Les mots de passe ne correspondent pas')
      return
    }

    if (formData.password.length < 6) {
      toast.error('Le mot de passe doit contenir au moins 6 caractères')
      return
    }

    setLoading(true)

    const { error } = await supabase.auth.signUp({
      email: formData.email,
      password: formData.password,
      options: {
        data: { full_name: formData.full_name, phone: formData.phone, role: 'client' }
      }
    })

    if (error) {
      toast.error(error.message)
    } else {
      toast.success('Compte créé ! Vérifiez votre email pour confirmer.')
      navigate('/login')
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 to-orange-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-float w-full max-w-sm p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-brand-500 rounded-2xl mb-4 shadow-lg">
            <span className="text-3xl">🛵</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 font-display">Créer un compte</h1>
          <p className="text-gray-500 text-sm mt-1">Rejoignez Firas Délivry</p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <Input label="Nom complet" placeholder="Ahmed Ben Ali" value={formData.full_name}
            onChange={set('full_name')} required />
          <Input label="Email" type="email" placeholder="ahmed@email.com"
            value={formData.email} onChange={set('email')} required />
          <Input label="Téléphone" type="tel" placeholder="+216 XX XXX XXX"
            value={formData.phone} onChange={set('phone')} />
          <Input label="Mot de passe" type="password" placeholder="••••••••"
            value={formData.password} onChange={set('password')} required />
          <Input label="Confirmer le mot de passe" type="password" placeholder="••••••••"
            value={formData.confirm_password} onChange={set('confirm_password')} required />

          <Button type="submit" loading={loading} className="w-full" size="lg">
            Créer mon compte
          </Button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Déjà un compte ?{' '}
          <Link to="/login" className="text-brand-600 font-medium hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  )
}
