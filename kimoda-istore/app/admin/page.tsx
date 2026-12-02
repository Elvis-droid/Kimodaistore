'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import {
  createClient, getImageUrl, formatPrice,
  ADMIN_EMAIL, BUCKET, CATEGORY_LABELS,
  type Product, type Category,
} from '@/lib/supabase'

interface FormState {
  name: string; description: string; price: string; category: Category; color: string
}
const BLANK: FormState = { name:'', description:'', price:'', category:'phone', color:'' }

function ThumbImg({ path, name }: { path: string; name: string }) {
  const [err, setErr] = useState(false)
  if (!path || err) return <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center text-2xl shrink-0">📱</div>
  return (
    <div className="relative w-14 h-14 rounded-2xl overflow-hidden bg-gray-50 shrink-0 border border-gray-100">
      <Image src={getImageUrl(path)} alt={name} fill className="object-cover" onError={() => setErr(true)}/>
    </div>
  )
}

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle}
      className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${on ? 'bg-green-500' : 'bg-gray-200'}`}>
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${on ? 'translate-x-6' : 'translate-x-0'}`}/>
    </button>
  )
}

function WAIcon({ size=16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={size} height={size}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  )
}

export default function AdminPage() {
  const router = useRouter()
  const [products,    setProducts]    = useState<Product[]>([])
  const [loading,     setLoading]     = useState(true)
  const [showForm,    setShowForm]    = useState(false)
  const [form,        setForm]        = useState<FormState>(BLANK)
  const [imageFile,   setImageFile]   = useState<File | null>(null)
  const [imagePreview,setImagePreview]= useState('')
  const [submitting,  setSubmitting]  = useState(false)
  const [error,       setError]       = useState('')
  const [deletingId,  setDeletingId]  = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase.from('products').select('*').order('created_at', { ascending: false })
    setProducts(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user || data.user.email?.toLowerCase() !== ADMIN_EMAIL) { router.replace('/'); return }
      load()
    })
  }, [router, load])

  function handleImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5*1024*1024) { setError('Picha ni kubwa sana. Max 5MB.'); return }
    if (!file.type.startsWith('image/')) { setError('Faili si picha.'); return }
    setImageFile(file); setError('')
    const reader = new FileReader()
    reader.onload = ev => setImagePreview(ev.target?.result as string)
    reader.readAsDataURL(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError('')
    if (!imageFile) { setError('Chagua picha kwanza.'); return }
    if (!form.name.trim()) { setError('Weka jina la bidhaa.'); return }
    if (!form.price || isNaN(parseFloat(form.price)) || parseFloat(form.price) < 0) { setError('Weka bei sahihi.'); return }

    setSubmitting(true)
    const supabase = createClient()
    const ext = imageFile.name.split('.').pop() ?? 'jpg'
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

    const { error: uploadErr } = await supabase.storage.from(BUCKET).upload(fileName, imageFile, { cacheControl:'3600', upsert:false })
    if (uploadErr) { setError(`Upload imeshindwa: ${uploadErr.message}`); setSubmitting(false); return }

    const { error: insertErr } = await supabase.from('products').insert({
      name: form.name.trim(), description: form.description.trim(),
      price: parseFloat(form.price), category: form.category,
      color: form.color.trim(), image_path: fileName, is_available: true,
    })
    if (insertErr) {
      setError(`Kuhifadhi kumeshindwa: ${insertErr.message}`)
      await supabase.storage.from(BUCKET).remove([fileName])
    } else {
      setForm(BLANK); setImageFile(null); setImagePreview(''); setShowForm(false); load()
    }
    setSubmitting(false)
  }

  async function toggle(product: Product) {
    const supabase = createClient()
    await supabase.from('products').update({ is_available: !product.is_available }).eq('id', product.id)
    setProducts(prev => prev.map(p => p.id === product.id ? {...p, is_available: !p.is_available} : p))
  }

  async function remove(product: Product) {
    if (!confirm(`Futa "${product.name}"? Haiwezi kurudishwa.`)) return
    setDeletingId(product.id)
    const supabase = createClient()
    if (product.image_path) await supabase.storage.from(BUCKET).remove([product.image_path])
    await supabase.from('products').delete().eq('id', product.id)
    setProducts(prev => prev.filter(p => p.id !== product.id))
    setDeletingId(null)
  }

  function cancelForm() { setForm(BLANK); setImageFile(null); setImagePreview(''); setError(''); setShowForm(false) }

  const totalAvail = products.filter(p => p.is_available).length
  const totalUnavail = products.filter(p => !p.is_available).length

  if (loading) return (
    <div className="flex items-center justify-center min-h-[70vh]">
      <div className="text-center">
        <div className="text-4xl mb-3 animate-pulse">⚙️</div>
        <p className="text-gray-400 text-sm font-medium">Inapakia dashboard...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ══ ADD FORM OVERLAY ══ */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col">
          {/* Sticky header */}
          <div className="bg-black text-white px-4 py-4 flex items-center gap-3 shrink-0 border-b border-white/5">
            <button onClick={cancelForm} className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors text-lg font-bold">←</button>
            <div className="flex-1">
              <h2 className="font-black text-base">Bidhaa Mpya</h2>
              <p className="text-gray-500 text-xs">Jaza maelezo yote kisha bonyeza hifadhi</p>
            </div>
          </div>

          {/* Scrollable form body */}
          <div className="flex-1 overflow-y-auto">
            <form id="new-product" onSubmit={handleSubmit} className="p-5 space-y-5 max-w-sm mx-auto pb-8">
              {/* Image upload */}
              <div>
                <label className="block text-xs font-black text-gray-700 mb-2 uppercase tracking-widest">Picha ya Bidhaa *</label>
                <div onClick={() => fileRef.current?.click()}
                  className={`relative border-2 border-dashed rounded-3xl cursor-pointer transition-all overflow-hidden ${imagePreview ? 'border-green-300 bg-green-50/30' : 'border-gray-200 hover:border-gray-400 bg-gray-50'}`}>
                  {imagePreview ? (
                    <div className="relative h-52">
                      <Image src={imagePreview} alt="Preview" fill className="object-contain p-4"/>
                      <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur-sm text-white text-xs px-3 py-1 rounded-full font-semibold">Bonyeza kubadilisha</div>
                    </div>
                  ) : (
                    <div className="h-36 flex flex-col items-center justify-center gap-2 text-gray-400">
                      <div className="text-4xl">📷</div>
                      <p className="text-sm font-semibold">Bonyeza hapa kupakia picha</p>
                      <p className="text-xs">JPEG · PNG · WebP · Max 5MB</p>
                    </div>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleImage} className="hidden"/>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-black text-gray-700 mb-2 uppercase tracking-widest">Jina la Bidhaa *</label>
                <input type="text" className="input" placeholder="Mfano: iPhone 15 Pro Case – Leather"
                  value={form.name} onChange={e => setForm({...form, name: e.target.value})}/>
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-black text-gray-700 mb-2 uppercase tracking-widest">Aina *</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['phone','cover','lens'] as Category[]).map(cat => (
                    <button key={cat} type="button" onClick={() => setForm({...form, category: cat})}
                      className={`py-3 rounded-2xl text-sm font-black border-2 transition-all ${form.category===cat ? 'border-black bg-black text-white' : 'border-gray-200 text-gray-500 hover:border-gray-400'}`}>
                      {cat==='phone'?'📱':cat==='cover'?'🛡️':'🔭'}<br/>
                      <span className="text-xs">{CATEGORY_LABELS[cat]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Color + Price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black text-gray-700 mb-2 uppercase tracking-widest">Rangi</label>
                  <input type="text" className="input" placeholder="Space Gray"
                    value={form.color} onChange={e => setForm({...form, color: e.target.value})}/>
                </div>
                <div>
                  <label className="block text-xs font-black text-gray-700 mb-2 uppercase tracking-widest">Bei (TZS) *</label>
                  <input type="number" className="input" placeholder="150000" min="0"
                    value={form.price} onChange={e => setForm({...form, price: e.target.value})}/>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-black text-gray-700 mb-2 uppercase tracking-widest">Maelezo</label>
                <textarea className="input resize-none h-24" placeholder="Maelezo mafupi ya bidhaa..."
                  value={form.description} onChange={e => setForm({...form, description: e.target.value})}/>
              </div>

              {error && (
                <div className="bg-red-50 border-2 border-red-100 text-red-600 text-sm px-4 py-3 rounded-2xl font-medium">⚠️ {error}</div>
              )}
            </form>
          </div>

          {/* Fixed bottom action */}
          <div className="bg-white border-t-2 border-gray-100 px-5 py-4 shrink-0 flex gap-3">
            <button onClick={cancelForm} className="btn-outline flex-none px-5">Ghairi</button>
            <button type="submit" form="new-product" disabled={submitting}
              className="btn-black flex-1 disabled:opacity-60 text-base py-3.5">
              {submitting ? '⏳ Inahifadhi...' : '✓ Hifadhi Bidhaa'}
            </button>
          </div>
        </div>
      )}

      {/* ══ DASHBOARD ══ */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Page header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-xl font-black text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-400 mt-0.5">Kimoda iStore Admin</p>
          </div>
          <button onClick={() => { setError(''); setShowForm(true) }}
            className="bg-green-500 hover:bg-green-400 text-white text-sm font-black px-5 py-2.5 rounded-full transition-colors shadow-lg shadow-green-500/20 flex items-center gap-2">
            <span className="text-lg leading-none">+</span> Ongeza
          </button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-center">
            <p className="text-2xl font-black text-gray-900">{products.length}</p>
            <p className="text-xs text-gray-400 font-semibold mt-0.5">Zote</p>
          </div>
          <div className="bg-green-50 rounded-2xl p-4 border border-green-100 shadow-sm text-center">
            <p className="text-2xl font-black text-green-600">{totalAvail}</p>
            <p className="text-xs text-green-500 font-semibold mt-0.5">Zinapatikana</p>
          </div>
          <div className="bg-red-50 rounded-2xl p-4 border border-red-100 shadow-sm text-center">
            <p className="text-2xl font-black text-red-500">{totalUnavail}</p>
            <p className="text-xs text-red-400 font-semibold mt-0.5">Haipatikani</p>
          </div>
        </div>

        {/* Product list */}
        {products.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm text-center py-16">
            <div className="text-5xl mb-3">📦</div>
            <p className="font-black text-gray-700">Hakuna bidhaa bado</p>
            <p className="text-sm text-gray-400 mt-1">Bonyeza &ldquo;Ongeza&rdquo; kuanza.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {products.map(p => (
              <div key={p.id}
                className={`flex items-center gap-3 bg-white rounded-2xl p-3.5 border border-gray-100 shadow-sm transition-opacity ${deletingId===p.id ? 'opacity-40' : ''}`}>
                <ThumbImg path={p.image_path} name={p.name}/>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 text-sm truncate">{p.name}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                      p.category==='phone'?'bg-blue-100 text-blue-700':p.category==='cover'?'bg-purple-100 text-purple-700':'bg-orange-100 text-orange-700'
                    }`}>
                      {p.category==='phone'?'📱':p.category==='cover'?'🛡️':'🔭'} {CATEGORY_LABELS[p.category]}
                    </span>
                    <span className="text-xs text-gray-500 font-bold">{formatPrice(p.price)}</span>
                    {p.color && <span className="text-xs text-gray-400">{p.color}</span>}
                  </div>
                </div>
                <div className="flex flex-col items-center gap-1 mr-1">
                  <Toggle on={p.is_available} onToggle={() => toggle(p)}/>
                  <span className={`text-xs font-bold ${p.is_available ? 'text-green-600' : 'text-gray-400'}`}>
                    {p.is_available ? 'Live' : 'Off'}
                  </span>
                </div>
                <button onClick={() => remove(p)} disabled={deletingId===p.id}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-red-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50 shrink-0 text-base">
                  🗑️
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Quick WA link */}
        <a href="https://wa.me/255621457008" target="_blank" rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 mt-6 bg-[#25D366] text-white font-bold text-sm px-6 py-3.5 rounded-2xl hover:bg-[#1da851] transition-colors shadow-lg shadow-green-500/15">
          <WAIcon size={16}/> Fikia WhatsApp Business
        </a>
      </div>
    </div>
  )
}
