import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(amount: number): string {
  return `${amount.toFixed(3)} DT`
}

export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat('fr-TN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  }).format(new Date(dateStr))
}

export function formatRelative(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'À l\'instant'
  if (mins < 60) return `Il y a ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `Il y a ${hours}h`
  return formatDate(dateStr)
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export async function uploadFile(bucket: string, file: File, path: string) {
  const { supabase } = await import('@/lib/supabase')
  return supabase.storage.from(bucket).upload(path, file, { upsert: true })
}

export function getPublicUrl(bucket: string, path: string): string {
  const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL as string
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${path}`
}
