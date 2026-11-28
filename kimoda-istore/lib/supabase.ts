import { createBrowserClient } from '@supabase/ssr'

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
export const ADMIN_EMAIL = (process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? 'joharimwasambili@gmail.com').toLowerCase()
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '255621457008'
export const BUCKET = 'Phone-images'

export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_KEY)
}

export function getImageUrl(imagePath: string): string {
  if (!imagePath) return ''
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${imagePath}`
}

export type Category = 'phone' | 'cover' | 'lens'

export interface Product {
  id: string
  name: string
  description: string
  price: number
  category: Category
  color: string
  image_path: string
  is_available: boolean
  created_at: string
  updated_at: string
}

export const CATEGORY_LABELS: Record<Category, string> = {
  phone: 'Simu',
  cover: 'Cover',
  lens: 'Lenzi',
}

export const CATEGORY_COLORS: Record<Category, string> = {
  phone: 'bg-blue-100 text-blue-700',
  cover: 'bg-purple-100 text-purple-700',
  lens: 'bg-orange-100 text-orange-700',
}

export function formatPrice(price: number): string {
  return `TZS ${price.toLocaleString('en-TZ')}`
}

export function makeWhatsAppUrl(product: Product): string {
  const lines = [
    `HABARI KIMODA NIMEPENDA HII BIDHAA KUTOKA KWENYE APP YA KIMODA ISTORE 🛍️`,
    ``,
    `📱 Bidhaa: ${product.name}`,
    product.color ? `🎨 Rangi: ${product.color}` : null,
    `🏷️ Aina: ${CATEGORY_LABELS[product.category]}`,
    `💰 Bei: ${formatPrice(product.price)}`,
    ``,
    `Niwasiliane nawe tafadhali! 🙏`,
  ]
  const message = lines.filter((l) => l !== null).join('\n')
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}
