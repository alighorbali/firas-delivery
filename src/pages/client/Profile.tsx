import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, ChevronRight, Shield, User, Phone, MapPin } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { Button, Input } from '@/components/ui'
import { getInitials } from '@/lib/utils'
import toast from 'react-hot-toast'

export function ProfilePage() {
  const navigate = useNavigate()
  const { profile, signOut, fetchProfile } = useAuthStore()
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    full_name: profile?.full_name || '',
    phone: profile?.phone || '',
    address: profile?.address || '',
  })

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  async function handleSave() {
    setLoading(true)
    const { error } = await supabase
      .from('profiles')
      .update(form)
      .eq('id', profile!.id)

    if (error) {
      toast.error('Erreur lors de la mise à jour')
    } else {
      await fetchProfile()
      toast.success('Profil mis à jour !')
      setEditing(false)
    }
    setLoading(false)
  }

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  const roleLabel: Record<string, string> = {
    client: 'Client', restaurateur: 'Restaurateur', super_admin: 'Super Admin'
  }

  return (
    <div className="space-y-5">
      {/* Avatar & name */}
      <div className="flex flex-col items-center py-6">
        <div className="w-20 h-20 bg-brand-500 rounded-3xl flex items-center justify-center text-2xl font-bold text-white shadow-lg">
          {getInitials(profile?.full_name || 'U')}
        </div>
        <h2 className="text-xl font-bold text-gray-900 mt-3 font-display">{profile?.full_name || 'Utilisateur'}</h2>
        <span className="text-sm text-gray-500 mt-0.5">{profile?.role && roleLabel[profile.role]}</span>

        {/* Admin shortcut */}
        {profile?.role === 'super_admin' && (
          <button
            onClick={() => navigate('/admin')}
            className="mt-3 flex items-center gap-1.5 text-sm text-brand-600 font-medium bg-brand-50 px-4 py-1.5 rounded-full"
          >
            <Shield size={14} /> Panel Admin
          </button>
        )}
        {profile?.role === 'restaurateur' && (
          <button
            onClick={() => navigate('/restaurant-dashboard')}
            className="mt-3 flex items-center gap-1.5 text-sm text-brand-600 font-medium bg-brand-50 px-4 py-1.5 rounded-full"
          >
            <ChevronRight size={14} /> Dashboard Restaurant
          </button>
        )}
      </div>

      {/* Info card */}
      <div className="bg-white rounded-2xl shadow-card border border-gray-100 divide-y divide-gray-50">
        {!editing ? (
          <>
            <InfoRow icon={<User size={16} />} label="Nom" value={profile?.full_name || '—'} />
            <InfoRow icon={<Phone size={16} />} label="Téléphone" value={profile?.phone || '—'} />
            <InfoRow icon={<MapPin size={16} />} label="Adresse" value={profile?.address || '—'} />
            <div className="p-4">
              <Button variant="outline" onClick={() => setEditing(true)} className="w-full">
                Modifier le profil
              </Button>
            </div>
          </>
        ) : (
          <div className="p-4 space-y-4">
            <Input label="Nom complet" value={form.full_name} onChange={set('full_name')} />
            <Input label="Téléphone" type="tel" value={form.phone} onChange={set('phone')} />
            <Input label="Adresse par défaut" value={form.address} onChange={set('address')} />
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setEditing(false)} className="flex-1">Annuler</Button>
              <Button loading={loading} onClick={handleSave} className="flex-1">Enregistrer</Button>
            </div>
          </div>
        )}
      </div>

      {/* Sign out */}
      <button
        onClick={handleSignOut}
        className="w-full flex items-center justify-center gap-2 py-3 text-red-500 font-medium text-sm hover:bg-red-50 rounded-2xl transition-colors"
      >
        <LogOut size={16} /> Se déconnecter
      </button>
    </div>
  )
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <div className="text-brand-500">{icon}</div>
      <div className="flex-1">
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-sm font-medium text-gray-800 mt-0.5">{value}</p>
      </div>
    </div>
  )
}
