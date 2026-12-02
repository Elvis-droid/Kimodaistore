'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import {
  createClient, getImageUrl, formatPrice, makeWhatsAppUrl,
  WHATSAPP_NUMBER, CATEGORY_LABELS, CATEGORY_COLORS,
  type Product, type Category,
} from '@/lib/supabase'

function WAIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={size} height={size} className="shrink-0">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  )
}

function ProductImg({ path, name }: { path: string; name: string }) {
  const [err, setErr] = useState(false)
  if (!path || err) return <div className="flex items-center justify-center h-full text-gray-200 text-5xl">📱</div>
  return (
    <Image src={getImageUrl(path)} alt={name} fill className="object-contain p-4"
      onError={() => setErr(true)} sizes="(max-width:640px) 50vw, 33vw" />
  )
}

function Skeleton() {
  return (
    <div className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm">
      <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-50 animate-pulse" />
      <div className="p-4 space-y-2.5">
        <div className="h-4 bg-gray-100 rounded-full animate-pulse w-4/5" />
        <div className="h-3 bg-gray-100 rounded-full animate-pulse w-2/5" />
        <div className="h-5 bg-gray-100 rounded-full animate-pulse w-3/5 mt-1" />
        <div className="h-9 bg-gray-100 rounded-2xl animate-pulse mt-3" />
      </div>
    </div>
  )
}

function ProductCard({ product, onClick }: { product: Product; onClick: () => void }) {
  return (
    <div onClick={onClick}
      className="bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer group border border-gray-100">
      <div className="relative aspect-square bg-gradient-to-b from-slate-50 to-gray-100 overflow-hidden">
        <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
          <ProductImg path={product.image_path} name={product.name} />
        </div>
        <div className="absolute top-2.5 left-2.5 z-10">
          <span className={`badge shadow-sm ${CATEGORY_COLORS[product.category]}`}>
            {product.category === 'phone' ? '📱' : product.category === 'cover' ? '🛡️' : '🔭'} {CATEGORY_LABELS[product.category]}
          </span>
        </div>
        {!product.is_available && (
          <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/70 via-black/30 to-transparent flex items-end justify-center pb-4">
            <span className="bg-red-500 text-white text-xs font-black px-4 py-1.5 rounded-full tracking-wider">SOLD OUT</span>
          </div>
        )}
      </div>
      <div className="p-4">
        <p className="font-bold text-gray-900 text-sm leading-tight line-clamp-2 mb-2">{product.name}</p>
        {product.color && (
          <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-500 text-xs px-2.5 py-0.5 rounded-full mb-2 font-medium">🎨 {product.color}</span>
        )}
        <p className="text-green-600 font-black text-lg leading-none mb-3">{formatPrice(product.price)}</p>
        <button
          onClick={(e) => { e.stopPropagation(); if (product.is_available) window.open(makeWhatsAppUrl(product), '_blank') }}
          disabled={!product.is_available}
          className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-2xl text-xs font-bold transition-all ${
            product.is_available
              ? 'bg-[#25D366] text-white hover:bg-[#1da851] active:scale-[0.98] shadow-md shadow-green-500/20'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}>
          {product.is_available ? <><WAIcon size={13}/> Agiza via WhatsApp</> : 'Haipatikani'}
        </button>
      </div>
    </div>
  )
}

function ProductModal({ product, onClose }: { product: Product; onClose: () => void }) {
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-[400px] rounded-t-[2.5rem] sm:rounded-3xl overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="relative aspect-square bg-gradient-to-b from-slate-50 to-gray-100">
          <ProductImg path={product.image_path} name={product.name} />
          <button onClick={onClose} className="absolute top-4 right-4 bg-black/60 backdrop-blur-sm hover:bg-black text-white w-9 h-9 rounded-full flex items-center justify-center transition-all text-sm font-black">✕</button>
          <div className="absolute bottom-4 left-4 flex items-center gap-2">
            <span className={`badge shadow-sm ${CATEGORY_COLORS[product.category]}`}>{CATEGORY_LABELS[product.category]}</span>
            <span className={`badge shadow-sm ${product.is_available ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
              {product.is_available ? '✓ Inapatikana' : '✗ Sold Out'}
            </span>
          </div>
        </div>
        <div className="p-5">
          <h2 className="text-xl font-black text-gray-900 mb-2 leading-tight">{product.name}</h2>
          {product.color && (
            <div className="flex items-center gap-2 mb-3">
              <span className="text-gray-400 text-sm">Rangi:</span>
              <span className="bg-gray-100 text-gray-700 text-sm font-semibold px-3 py-0.5 rounded-full">{product.color}</span>
            </div>
          )}
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-100 rounded-2xl px-4 py-3 mb-4">
            <p className="text-xs text-green-600 font-bold uppercase tracking-wider mb-0.5">Bei</p>
            <p className="text-3xl font-black text-green-600">{formatPrice(product.price)}</p>
          </div>
          {product.description && <p className="text-sm text-gray-500 leading-relaxed mb-5">{product.description}</p>}
          {product.is_available ? (
            <a href={makeWhatsAppUrl(product)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp w-full text-sm py-3.5">
              <WAIcon size={20}/> Agiza Sasa via WhatsApp
            </a>
          ) : (
            <div className="bg-red-50 border border-red-100 text-red-500 py-3.5 rounded-2xl text-sm font-bold text-center">Bidhaa Hii Haipatikani Sasa</div>
          )}
          <button onClick={onClose} className="btn-outline w-full text-center mt-3">← Rudi</button>
        </div>
      </div>
    </div>
  )
}

const FILTERS: { key: 'all' | Category; label: string; icon: string }[] = [
  { key: 'all',   label: 'Zote',  icon: '✦' },
  { key: 'phone', label: 'Simu',  icon: '📱' },
  { key: 'cover', label: 'Cover', icon: '🛡️' },
  { key: 'lens',  label: 'Lenzi', icon: '🔭' },
]

const FEATURES = ['📱 Simu za iPhone','🛡️ Cover za Ubora','🔭 Lenzi Bora','⚡ Delivery Haraka','✓ Bei Nzuri','💬 Agiza via WhatsApp','🌍 Dar es Salaam']

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading,  setLoading]  = useState(true)
  const [filter,   setFilter]   = useState<'all' | Category>('all')
  const [selected, setSelected] = useState<Product | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const supabase = createClient()
    let q = supabase.from('products').select('*').order('created_at', { ascending: false })
    if (filter !== 'all') q = q.eq('category', filter)
    const { data } = await q
    setProducts(data ?? [])
    setLoading(false)
  }, [filter])

  useEffect(() => { load() }, [load])

  return (
    <>
      {/* ══ HERO ══ */}
      <section className="relative bg-black overflow-hidden">
        <div className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-80 h-80 bg-green-500 rounded-full blur-[90px] opacity-20 pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-56 h-56 bg-emerald-400 rounded-full blur-[80px] opacity-10 pointer-events-none" />

        <div className="relative max-w-lg mx-auto px-4 pt-14 pb-10 text-center">
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 backdrop-blur-sm text-green-400 text-xs font-bold px-4 py-1.5 rounded-full mb-6 uppercase tracking-widest">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            Tanzania&apos;s Premium iPhone Store
          </div>
          <h1 className="text-white font-black leading-none tracking-tight">
            <span className="block text-7xl sm:text-8xl">KIMODA</span>
            <span className="block text-5xl sm:text-6xl text-green-400 tracking-widest mt-1">iSTORE</span>
          </h1>
          <p className="text-gray-400 text-sm mt-5 mb-8 leading-relaxed max-w-xs mx-auto">
            Simu · Cover · Lenzi za iPhone bora.<br/>Bei nzuri. Delivery haraka. Dar es Salaam.
          </p>
          <a href="#products"
            className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-400 text-white font-bold text-sm px-8 py-3.5 rounded-full transition-all shadow-xl shadow-green-500/30 hover:-translate-y-0.5">
            Angalia Bidhaa
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7"/>
            </svg>
          </a>
        </div>
        <div className="relative border-t border-white/5 bg-white/[0.03]">
          <div className="flex items-center gap-8 px-6 py-3 overflow-x-auto no-scrollbar">
            {FEATURES.map(item => <span key={item} className="text-xs text-gray-500 font-semibold whitespace-nowrap">{item}</span>)}
          </div>
        </div>
      </section>

      {/* ══ FILTER ══ */}
      <div id="products" className="sticky top-16 z-30 bg-white/95 backdrop-blur-sm border-b border-gray-100 shadow-sm">
        <div className="flex gap-2 px-4 py-3 overflow-x-auto no-scrollbar">
          {FILTERS.map(({ key, label, icon }) => (
            <button key={key} onClick={() => setFilter(key)}
              className={`flex items-center gap-1.5 whitespace-nowrap text-sm font-bold px-5 py-2 rounded-full transition-all border-2 ${
                filter === key
                  ? 'bg-black text-white border-black'
                  : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400 hover:text-gray-900'
              }`}>
              <span className="text-base">{icon}</span>{label}
            </button>
          ))}
        </div>
      </div>

      {/* ══ GRID ══ */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">{Array.from({length:6}).map((_,i)=><Skeleton key={i}/>)}</div>
        ) : products.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-7xl mb-4">📦</div>
            <p className="font-black text-gray-700 text-lg">Hakuna bidhaa</p>
            <p className="text-sm text-gray-400 mt-2">Bidhaa zitaonekana hapa hivi karibuni</p>
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-6 bg-[#25D366] text-white font-bold text-sm px-6 py-3 rounded-full hover:bg-[#1da851] transition-colors">
              <WAIcon size={16}/> Wasiliana nasi
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {products.map(p => <ProductCard key={p.id} product={p} onClick={() => setSelected(p)}/>)}
          </div>
        )}
      </div>

      {/* ══ FOOTER ══ */}
      <footer className="bg-black text-white mt-6">
        <div className="max-w-2xl mx-auto px-4 py-10 text-center">
          <div className="font-black text-2xl mb-1">KIMODA <span className="text-green-400">iSTORE</span></div>
          <p className="text-gray-600 text-xs mb-6">Dar es Salaam, Tanzania</p>
          <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#1da851] text-white font-bold text-sm px-7 py-3 rounded-full transition-colors mb-6 shadow-lg shadow-green-500/20">
            <WAIcon size={16}/> +255 621 457 008
          </a>
          <p className="text-gray-700 text-xs">© 2024 Kimoda iStore · All rights reserved</p>
        </div>
      </footer>

      {/* ══ FLOATING WA ══ */}
      <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer"
        className="fixed bottom-6 right-5 z-40 bg-[#25D366] text-white w-14 h-14 rounded-full flex items-center justify-center shadow-2xl wa-pulse hover:scale-110 transition-transform"
        title="Wasiliana nasi">
        <WAIcon size={26}/>
      </a>

      {selected && <ProductModal product={selected} onClose={() => setSelected(null)}/>}
    </>
  )
}
