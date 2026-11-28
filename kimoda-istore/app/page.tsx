'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import {
  createClient,
  getImageUrl,
  formatPrice,
  makeWhatsAppUrl,
  WHATSAPP_NUMBER,
  CATEGORY_LABELS,
  CATEGORY_COLORS,
  type Product,
  type Category,
} from '@/lib/supabase'

// ─── Icons ───────────────────────────────────────────────────────────────────

function WAIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={size} height={size}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  )
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      <div className="aspect-square bg-gray-100 animate-pulse" />
      <div className="p-3 space-y-2">
        <div className="h-3.5 bg-gray-100 rounded animate-pulse" />
        <div className="h-3 bg-gray-100 rounded w-2/3 animate-pulse" />
        <div className="h-9 bg-gray-100 rounded-full animate-pulse mt-3" />
      </div>
    </div>
  )
}

// ─── Product Image ─────────────────────────────────────────────────────────────

function ProductImg({ path, name }: { path: string; name: string }) {
  const [err, setErr] = useState(false)
  if (!path || err) {
    return (
      <div className="flex items-center justify-center h-full text-gray-200 text-5xl bg-gray-50">
        📱
      </div>
    )
  }
  return (
    <Image
      src={getImageUrl(path)}
      alt={name}
      fill
      className="object-contain p-3"
      onError={() => setErr(true)}
      sizes="(max-width: 640px) 50vw, 33vw"
    />
  )
}

// ─── Product Modal ─────────────────────────────────────────────────────────────

function ProductModal({ product, onClose }: { product: Product; onClose: () => void }) {
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image */}
        <div className="relative aspect-square bg-gray-50">
          <ProductImg path={product.image_path} name={product.name} />

          <button
            onClick={onClose}
            className="absolute top-3 right-3 bg-black/50 hover:bg-black/70 text-white w-8 h-8 rounded-full flex items-center justify-center transition-colors text-sm"
          >
            ✕
          </button>

          <div className="absolute top-3 left-3">
            <span className={`badge ${product.is_available ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
              {product.is_available ? '✓ Inapatikana' : '✗ Haipatikani'}
            </span>
          </div>
        </div>

        {/* Details */}
        <div className="p-5">
          <div className="flex items-start gap-2 mb-1">
            <h2 className="flex-1 text-lg font-bold text-gray-900 leading-tight">{product.name}</h2>
            <span className={`badge mt-0.5 shrink-0 ${CATEGORY_COLORS[product.category]}`}>
              {CATEGORY_LABELS[product.category]}
            </span>
          </div>

          {product.color && (
            <p className="text-sm text-gray-500 mb-1">🎨 {product.color}</p>
          )}

          <p className="text-2xl font-bold text-green-700 mb-3">{formatPrice(product.price)}</p>

          {product.description && (
            <p className="text-sm text-gray-500 leading-relaxed mb-5">{product.description}</p>
          )}

          {product.is_available ? (
            <a
              href={makeWhatsAppUrl(product)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp w-full"
            >
              <WAIcon size={18} />
              Agiza Sasa via WhatsApp
            </a>
          ) : (
            <div className="bg-gray-100 text-gray-400 py-2.5 rounded-full text-sm font-medium text-center">
              Haipatikani kwa sasa
            </div>
          )}

          <button onClick={onClose} className="btn-outline w-full text-center mt-3">
            Rudi
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Filters ──────────────────────────────────────────────────────────────────

const FILTERS: { key: 'all' | Category; label: string }[] = [
  { key: 'all', label: 'Zote' },
  { key: 'phone', label: '📱 Simu' },
  { key: 'cover', label: '🛡️ Cover' },
  { key: 'lens', label: '🔭 Lenzi' },
]

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | Category>('all')
  const [selected, setSelected] = useState<Product | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const supabase = createClient()

    let query = supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })

    if (filter !== 'all') query = query.eq('category', filter)

    const { data } = await query
    setProducts(data ?? [])
    setLoading(false)
  }, [filter])

  useEffect(() => { load() }, [load])

  return (
    <>
      {/* ── Hero ── */}
      <div className="bg-black text-white">
        <div className="max-w-2xl mx-auto px-4 py-10 text-center">
          <span className="inline-block bg-green-500 text-black text-xs font-bold tracking-widest px-3 py-1 rounded-full mb-4 uppercase">
            🇹🇿 Tanzania
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight mb-3">
            Premium iPhone<br />Accessories
          </h1>
          <p className="text-gray-400 text-sm mb-6">
            Simu, cover na lenzi bora kwa bei nzuri.<br />
            Agiza sasa — straight to WhatsApp.
          </p>
          <a
            href="#products"
            className="inline-block bg-green-500 text-black text-sm font-bold px-6 py-2.5 rounded-full hover:bg-green-400 transition-colors"
          >
            Angalia Bidhaa ↓
          </a>
        </div>
      </div>

      {/* ── Category Filter ── */}
      <div id="products" className="sticky top-16 z-30 bg-white border-b border-gray-100 shadow-sm">
        <div className="flex gap-2 px-4 py-3 overflow-x-auto no-scrollbar">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`whitespace-nowrap text-sm font-medium px-4 py-1.5 rounded-full transition-all ${
                filter === key
                  ? 'bg-black text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Product Grid ── */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} />)}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">📦</div>
            <p className="font-semibold text-gray-700">Hakuna bidhaa</p>
            <p className="text-sm text-gray-400 mt-1">Bidhaa zitaonekana hapa hivi karibuni</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer overflow-hidden"
                onClick={() => setSelected(p)}
              >
                {/* Image */}
                <div className="relative aspect-square bg-gray-50">
                  <ProductImg path={p.image_path} name={p.name} />
                  {!p.is_available && (
                    <div className="absolute inset-0 bg-black/30 rounded-t-2xl flex items-center justify-center">
                      <span className="bg-red-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                        Haipatikani
                      </span>
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="p-3">
                  <p className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2 mb-0.5">
                    {p.name}
                  </p>
                  {p.color && (
                    <p className="text-xs text-gray-400 mb-1">{p.color}</p>
                  )}
                  <p className="text-green-700 font-bold text-sm mb-2">{formatPrice(p.price)}</p>

                  {/* Quick order button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      if (p.is_available) window.open(makeWhatsAppUrl(p), '_blank')
                    }}
                    disabled={!p.is_available}
                    className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold transition-all ${
                      p.is_available
                        ? 'bg-[#25D366] text-white hover:bg-[#1da851] active:scale-95'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    {p.is_available ? (
                      <>
                        <WAIcon size={12} />
                        Agiza
                      </>
                    ) : (
                      'Haipatikani'
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-100 text-center py-8 text-xs text-gray-400">
        <p className="mb-1">© 2024 Kimoda iStore · Dar es Salaam, Tanzania</p>
        <a
          href={`https://wa.me/${WHATSAPP_NUMBER}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-green-600 hover:text-green-700 font-medium"
        >
          WhatsApp: +255 621 457 008
        </a>
      </footer>

      {/* ── Modal ── */}
      {selected && (
        <ProductModal product={selected} onClose={() => setSelected(null)} />
      )}
    </>
  )
}
