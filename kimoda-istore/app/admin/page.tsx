'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import {
  createClient,
  getImageUrl,
  formatPrice,
  ADMIN_EMAIL,
  BUCKET,
  CATEGORY_LABELS,
  type Product,
  type Category,
} from '@/lib/supabase'

// ─── Types ───────────────────────────────────────────────────────────────────

interface FormState {
  name: string
  description: string
  price: string
  category: Category
  color: string
}

const BLANK: FormState = { name: '', description: '', price: '', category: 'phone', color: '' }

// ─── Image preview with error fallback ───────────────────────────────────────

function ThumbImg({ path, name }: { path: string; name: string }) {
  const [err, setErr] = useState(false)
  if (!path || err)
    return <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center text-xl">📱</div>
  return (
    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-gray-50 shrink-0">
      <Image src={getImageUrl(path)} alt={name} fill className="object-cover" onError={() => setErr(true)} />
    </div>
  )
}

// ─── Toggle switch ────────────────────────────────────────────────────────────

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${on ? 'bg-green-500' : 'bg-gray-300'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${on ? 'translate-x-5' : 'translate-x-0'}`}
      />
    </button>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function AdminPage() {
  const router = useRouter()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FormState>(BLANK)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  // ── Load products ──────────────────────────────────────────────────────────

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase.from('products').select('*').order('created_at', { ascending: false })
    setProducts(data ?? [])
    setLoading(false)
  }, [])

  // ── Auth check (belt + suspenders alongside middleware) ────────────────────

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user || data.user.email?.toLowerCase() !== ADMIN_EMAIL) {
        router.replace('/')
      } else {
        load()
      }
    })
  }, [router, load])

  // ── Image picker ──────────────────────────────────────────────────────────

  function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { setError('Picha ni kubwa sana. Max 5MB.'); return }
    if (!file.type.startsWith('image/')) { setError('Faili si picha.'); return }
    setImageFile(file)
    setError('')
    const reader = new FileReader()
    reader.onload = (ev) => setImagePreview(ev.target?.result as string)
    reader.readAsDataURL(file)
  }

  // ── Submit new product ─────────────────────────────────────────────────────

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!imageFile) { setError('Chagua picha kwanza.'); return }
    if (!form.name.trim()) { setError('Weka jina la bidhaa.'); return }
    if (!form.price || isNaN(parseFloat(form.price)) || parseFloat(form.price) < 0) {
      setError('Weka bei sahihi.'); return
    }

    setSubmitting(true)
    const supabase = createClient()

    // Upload image to Supabase Storage
    const ext = imageFile.name.split('.').pop() ?? 'jpg'
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

    const { error: uploadErr } = await supabase.storage
      .from(BUCKET)
      .upload(fileName, imageFile, { cacheControl: '3600', upsert: false })

    if (uploadErr) {
      setError(`Upload imeshindwa: ${uploadErr.message}`)
      setSubmitting(false)
      return
    }

    // Insert product record
    const { error: insertErr } = await supabase.from('products').insert({
      name: form.name.trim(),
      description: form.description.trim(),
      price: parseFloat(form.price),
      category: form.category,
      color: form.color.trim(),
      image_path: fileName,
      is_available: true,
    })

    if (insertErr) {
      setError(`Kuhifadhi kumeshindwa: ${insertErr.message}`)
      await supabase.storage.from(BUCKET).remove([fileName])
    } else {
      setForm(BLANK)
      setImageFile(null)
      setImagePreview('')
      setShowForm(false)
      load()
    }

    setSubmitting(false)
  }

  // ── Toggle availability ───────────────────────────────────────────────────

  async function toggle(product: Product) {
    const supabase = createClient()
    await supabase.from('products').update({ is_available: !product.is_available }).eq('id', product.id)
    setProducts((prev) => prev.map((p) => p.id === product.id ? { ...p, is_available: !p.is_available } : p))
  }

  // ── Delete product ────────────────────────────────────────────────────────

  async function remove(product: Product) {
    if (!confirm(`Futa "${product.name}"? Haiwezi kurudishwa.`)) return
    setDeletingId(product.id)
    const supabase = createClient()
    if (product.image_path) await supabase.storage.from(BUCKET).remove([product.image_path])
    await supabase.from('products').delete().eq('id', product.id)
    setProducts((prev) => prev.filter((p) => p.id !== product.id))
    setDeletingId(null)
  }

  // ── Cancel form ───────────────────────────────────────────────────────────

  function cancelForm() {
    setForm(BLANK); setImageFile(null); setImagePreview(''); setError(''); setShowForm(false)
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-gray-400 animate-pulse text-sm">Inapakia...</div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-sm text-gray-400">{products.length} bidhaa</p>
        </div>
        {!showForm && (
          <button onClick={() => setShowForm(true)} className="btn-black flex items-center gap-2">
            <span className="text-lg leading-none">+</span>
            Ongeza Bidhaa
          </button>
        )}
      </div>

      {/* ════════════════════════════════════════
          ADD PRODUCT FORM
      ════════════════════════════════════════ */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm mb-6 overflow-hidden">
          <div className="bg-black text-white px-5 py-3.5 flex items-center justify-between">
            <h2 className="font-semibold text-sm">Bidhaa Mpya</h2>
            <button onClick={cancelForm} className="text-gray-400 hover:text-white text-lg leading-none">✕</button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {/* Image Upload */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wide">
                Picha ya Bidhaa *
              </label>
              <div
                onClick={() => fileRef.current?.click()}
                className={`relative border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                  imagePreview ? 'border-green-300' : 'border-gray-200 hover:border-gray-400'
                }`}
              >
                {imagePreview ? (
                  <div className="relative h-48">
                    <Image src={imagePreview} alt="Preview" fill className="object-contain p-3 rounded-xl" />
                    <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-0.5 rounded-full">
                      Bonyeza kubadilisha
                    </div>
                  </div>
                ) : (
                  <div className="h-32 flex flex-col items-center justify-center text-gray-400 gap-2">
                    <span className="text-3xl">📷</span>
                    <span className="text-sm">Bonyeza hapa kupakia picha</span>
                    <span className="text-xs">JPEG, PNG, WebP · Max 5MB</span>
                  </div>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" onChange={handleImage} className="hidden" />
            </div>

            {/* Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                Jina la Bidhaa *
              </label>
              <input
                type="text"
                className="input"
                placeholder="Mfano: iPhone 15 Pro Case"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                Aina *
              </label>
              <div className="flex gap-2">
                {(['phone', 'cover', 'lens'] as Category[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setForm({ ...form, category: cat })}
                    className={`flex-1 py-2 rounded-xl text-sm font-semibold border-2 transition-all ${
                      form.category === cat
                        ? 'border-black bg-black text-white'
                        : 'border-gray-200 text-gray-600 hover:border-gray-400'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            {/* Color + Price row */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                  Rangi
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Mfano: Space Gray"
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                  Bei (TZS) *
                </label>
                <input
                  type="number"
                  className="input"
                  placeholder="150000"
                  min="0"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                Maelezo
              </label>
              <textarea
                className="input resize-none h-20"
                placeholder="Maelezo mafupi ya bidhaa..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5 rounded-xl">
                {error}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={cancelForm} className="btn-outline flex-1">
                Ghairi
              </button>
              <button type="submit" disabled={submitting} className="btn-black flex-1 disabled:opacity-60">
                {submitting ? 'Inahifadhi...' : 'Hifadhi Bidhaa'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ════════════════════════════════════════
          PRODUCT LIST
      ════════════════════════════════════════ */}
      {products.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">📦</div>
          <p className="font-medium text-gray-600">Hakuna bidhaa bado</p>
          <p className="text-sm mt-1">Bonyeza &ldquo;Ongeza Bidhaa&rdquo; kuanza.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="grid grid-cols-[1fr_auto_auto] text-xs font-semibold text-gray-400 uppercase tracking-wide px-4 py-2.5 border-b border-gray-100 bg-gray-50">
            <span>Bidhaa</span>
            <span className="pr-5">Hali</span>
            <span />
          </div>

          {products.map((p, idx) => (
            <div
              key={p.id}
              className={`flex items-center gap-3 px-4 py-3 ${idx < products.length - 1 ? 'border-b border-gray-100' : ''} ${deletingId === p.id ? 'opacity-50' : ''}`}
            >
              {/* Thumbnail */}
              <ThumbImg path={p.image_path} name={p.name} />

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 text-sm truncate">{p.name}</p>
                <p className="text-xs text-gray-400">{CATEGORY_LABELS[p.category]} · {formatPrice(p.price)}</p>
                {p.color && <p className="text-xs text-gray-300">{p.color}</p>}
              </div>

              {/* Availability toggle */}
              <div className="flex flex-col items-center gap-0.5 mr-2">
                <Toggle on={p.is_available} onToggle={() => toggle(p)} />
                <span className={`text-xs font-medium ${p.is_available ? 'text-green-600' : 'text-gray-400'}`}>
                  {p.is_available ? 'Inapatikana' : 'Haipatikani'}
                </span>
              </div>

              {/* Delete */}
              <button
                onClick={() => remove(p)}
                disabled={deletingId === p.id}
                className="text-red-400 hover:text-red-600 hover:bg-red-50 w-8 h-8 rounded-lg flex items-center justify-center transition-colors text-sm disabled:opacity-50"
                title="Futa bidhaa"
              >
                🗑️
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
