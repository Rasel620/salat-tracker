import { useEffect, useMemo, useState } from 'react'
import { SURAHS } from '../lib/quranData'
import type { Surah } from '../lib/quranData'
import { FALLBACK_AYAH } from '../lib/quranFallback'
import type { FallbackAyah } from '../lib/quranFallback'
import { toBanglaDigits } from '../lib/storage'
import Icon from '../components/Icon'

const bn = (n: number) => toBanglaDigits(String(n))
const CACHE_KEY = (n: number) => `salat-tracker-quran-v2-${n}`
const BOOKMARKS_KEY = 'salat-tracker-quran-bookmarks'
const LAYERS_KEY = 'salat-tracker-quran-layers'

function loadBookmarks(): number[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((x): x is number => typeof x === 'number')
      : []
  } catch {
    return []
  }
}

interface AyahText {
  ar: string
  tr: string
  bn: string
}

interface LayerPrefs {
  ar: boolean
  tr: boolean
  bn: boolean
}

function loadLayers(): LayerPrefs {
  try {
    const raw = localStorage.getItem(LAYERS_KEY)
    if (!raw) return { ar: true, tr: true, bn: true }
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed === 'object' && parsed !== null) {
      const p = parsed as Partial<LayerPrefs>
      return {
        ar: p.ar !== false,
        tr: p.tr !== false,
        bn: p.bn !== false,
      }
    }
    return { ar: true, tr: true, bn: true }
  } catch {
    return { ar: true, tr: true, bn: true }
  }
}

function isAyahTextArray(v: unknown): v is AyahText[] {
  return (
    Array.isArray(v) &&
    v.every(
      (x) =>
        typeof x === 'object' &&
        x !== null &&
        typeof (x as AyahText).ar === 'string' &&
        typeof (x as AyahText).tr === 'string' &&
        typeof (x as AyahText).bn === 'string',
    )
  )
}

/** Tanzil Uthmani text-এর প্রথম আয়াতে থাকা BOM চিহ্ন সরানো (পাঠ বদলানো নয়)। */
const cleanAr = (t: string) => t.replace(/^\uFEFF/, '')

interface EditionsResponse {
  data?: {
    edition?: { identifier?: string }
    ayahs?: { text?: string }[]
  }[]
}

/**
 * কুরআন — ১১৪ সূরার তালিকা + আরবি, উচ্চারণ ও বাংলা অনুবাদসহ পড়ার ভিউ।
 * আরবি: Tanzil.net (Uthmani) — AlQuran Cloud থেকে হুবহু আসে, হাতে টাইপ করা
 * হয় না। অনুবাদ: bn.bengali (মুহিউদ্দিন খান)। উচ্চারণ: en.transliteration
 * (লাতিন অক্ষরে — বাংলা অক্ষরে প্রতি-আয়াত উচ্চারণের কোনো বিশ্বস্ত অনলাইন
 * উৎস নেই, তাই উচ্চারণ লাতিন অক্ষরেই দেখানো হয়)।
 * পড়া সূরা লোকালি ক্যাশে থাকে, তাই একবার পড়লে অফলাইনেও খুলবে।
 */
export default function QuranPage() {
  const [query, setQuery] = useState('')
  const [onlyBookmarks, setOnlyBookmarks] = useState(false)
  const [bookmarks, setBookmarks] = useState<number[]>(loadBookmarks)
  const [selected, setSelected] = useState<Surah | null>(null)
  const [ayahs, setAyahs] = useState<AyahText[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)
  const [layers, setLayers] = useState<LayerPrefs>(loadLayers)
  const [isOfflineFallback, setIsOfflineFallback] = useState(false)

  const toggleLayer = (key: keyof LayerPrefs) => {
    setLayers((prev) => {
      const next = { ...prev, [key]: !prev[key] }
      try {
        localStorage.setItem(LAYERS_KEY, JSON.stringify(next))
      } catch {
        /* পছন্দ না থাকলেও পড়া যাবে */
      }
      return next
    })
  }

  const toggleBookmark = (n: number) => {
    setBookmarks((prev) => {
      const next = prev.includes(n)
        ? prev.filter((x) => x !== n)
        : [...prev, n]
      try {
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next))
      } catch {
        /* স্টোরেজ না থাকলে বুকমার্ক শুধু এই সেশনে থাকবে */
      }
      return next
    })
  }

  const filtered = useMemo(() => {
    const q = query.trim()
    let list = SURAHS
    if (onlyBookmarks) list = list.filter((s) => bookmarks.includes(s.n))
    if (!q) return list
    const qBn = toBanglaDigits(q)
    return list.filter(
      (s) =>
        s.bn.includes(q) ||
        String(s.n) === q ||
        bn(s.n) === qBn ||
        bn(s.n).includes(q),
    )
  }, [query, onlyBookmarks, bookmarks])

  useEffect(() => {
    if (!selected) return
    let cancelled = false
    setAyahs(null)
    setLoadError(false)
    setIsOfflineFallback(false)
    const cached = (() => {
      try {
        const raw = localStorage.getItem(CACHE_KEY(selected.n))
        if (!raw) return null
        const parsed: unknown = JSON.parse(raw)
        return isAyahTextArray(parsed) ? parsed : null
      } catch {
        return null
      }
    })()
    if (cached) {
      setAyahs(cached)
      return
    }
    const fallback: FallbackAyah[] | undefined = FALLBACK_AYAH[selected.n]
    setLoading(true)
    fetch(
      `https://api.alquran.cloud/v1/surah/${selected.n}/editions/quran-uthmani,bn.bengali,en.transliteration`,
    )
      .then((res) => {
        if (!res.ok) throw new Error('fetch failed')
        return res.json() as Promise<EditionsResponse>
      })
      .then((data) => {
        if (cancelled) return
        const byId = new Map<string, { text?: string }[]>()
        for (const ed of data.data ?? []) {
          const id = ed.edition?.identifier
          if (id) byId.set(id, ed.ayahs ?? [])
        }
        const ar = byId.get('quran-uthmani') ?? []
        const bnText = byId.get('bn.bengali') ?? []
        const tr = byId.get('en.transliteration') ?? []
        const count = Math.min(ar.length, bnText.length, tr.length)
        const texts: AyahText[] = []
        for (let i = 0; i < count; i++) {
          const a = cleanAr(ar[i]?.text ?? '')
          const b = bnText[i]?.text ?? ''
          const t = tr[i]?.text ?? ''
          if (a.length > 0 && b.length > 0) texts.push({ ar: a, tr: t, bn: b })
        }
        if (texts.length === 0) throw new Error('empty')
        try {
          localStorage.setItem(CACHE_KEY(selected.n), JSON.stringify(texts))
        } catch {
          /* ক্যাশে না রাখা গেলেও পড়া যাবে */
        }
        setAyahs(texts)
      })
      .catch(() => {
        if (cancelled) return
        if (fallback) {
          setAyahs(fallback)
          setIsOfflineFallback(true)
        } else {
          setLoadError(true)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selected, reloadTick])

  if (selected) {
    return (
      <div className="page-stack">
        <section className="card">
          <button
            type="button"
            className="btn-mini"
            style={{ minHeight: 44 }}
            onClick={() => setSelected(null)}
          >
            <Icon name="arrow-left" size={16} /> সব সূরায় ফিরুন
          </button>
          <h2>
            {bn(selected.n)}. {selected.bn}
          </h2>
          <p className="muted" style={{ margin: '4px 0 0' }}>
            {bn(selected.ayahs)} আয়াত · {selected.type} · আরবি, উচ্চারণ ও
            বাংলা অনুবাদ
          </p>
          <div
            className="q-layer-toggles"
            role="group"
            aria-label="কী কী দেখাবেন"
          >
            {(
              [
                ['ar', 'আরবি'],
                ['tr', 'উচ্চারণ'],
                ['bn', 'অনুবাদ'],
              ] as [keyof LayerPrefs, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`q-layer-chip ${layers[key] ? 'active' : ''}`}
                aria-pressed={layers[key]}
                onClick={() => toggleLayer(key)}
              >
                {label}
              </button>
            ))}
          </div>
          {loading && <p className="muted">সূরা লোড হচ্ছে…</p>}
          {loadError && (
            <div className="gentle">
              <p style={{ margin: 0 }}>
                ইন্টারনেট সংযোগ পাওয়া যায়নি — পরে আবার চেষ্টা করুন
              </p>
              <button
                type="button"
                className="btn-primary"
                style={{ marginTop: 12 }}
                onClick={() => setReloadTick((t) => t + 1)}
              >
                <Icon name="refresh" size={16} /> আবার চেষ্টা করুন
              </button>
            </div>
          )}
          {ayahs && (
            <div style={{ marginTop: 12 }}>
              {ayahs.map((a, i) => (
                <article key={i} className="q-ayah-card">
                  <span className="q-ayah-num" aria-label={`আয়াত ${i + 1}`}>
                    {bn(i + 1)}
                  </span>
                  {layers.ar && (
                    <p className="q-ar" dir="rtl" lang="ar">
                      {a.ar}
                    </p>
                  )}
                  {layers.tr && a.tr && (
                    <p className="q-tr">
                      <span className="q-tr-label">উচ্চারণ</span> {a.tr}
                    </p>
                  )}
                  {layers.bn && <p className="q-bn">{a.bn}</p>}
                </article>
              ))}
              {isOfflineFallback && (
                <p className="muted" style={{ fontSize: 13 }}>
                  অফলাইন পাঠ দেখানো হচ্ছে — ইন্টারনেট পেলে সর্বশেষ পাঠ লোড
                  হবে।
                </p>
              )}
              <p className="q-credit">
                আরবি: Tanzil.net (Uthmani) via AlQuran Cloud · অনুবাদ:
                মুহিউদ্দিন খান · উচ্চারণ লাতিন অক্ষরে (AlQuran Cloud)।
              </p>
            </div>
          )}
        </section>
      </div>
    )
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h2 className="h2-icon"><Icon name="book-open" size={20} /> কুরআন (১১৪টি সূরা)</h2>
        <p className="muted" style={{ margin: '4px 0 0' }}>
          সূরা খুঁজে পড়ুন — আরবি, উচ্চারণ ও বাংলা অনুবাদসহ। বুকমার্ক করা সূরা
          পরে দ্রুত খুঁজে পাবেন।
        </p>
        <div className="dua-search">
          <span className="search-ic" aria-hidden>
            <Icon name="search" size={18} />
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="সূরার নাম বা নম্বর খুঁজুন… যেমন: ইয়াসিন"
            aria-label="সূরা খুঁজুন"
          />
        </div>
        <div className="cat-chips" role="group" aria-label="ফিল্টার">
          <button
            type="button"
            className={`cat-chip ${!onlyBookmarks ? 'active' : ''}`}
            onClick={() => setOnlyBookmarks(false)}
          >
            সবগুলো
          </button>
          <button
            type="button"
            className={`cat-chip ${onlyBookmarks ? 'active' : ''}`}
            onClick={() => setOnlyBookmarks(true)}
          >
            <Icon name="bookmark" size={15} /> বুকমার্ক
            {bookmarks.length > 0 ? ` (${bn(bookmarks.length)})` : ''}
          </button>
        </div>
        {filtered.length === 0 ? (
          <p className="muted" style={{ marginTop: 12 }}>
            {onlyBookmarks
              ? 'এখনো কোনো সূরা বুকমার্ক করা হয়নি — সূরার পাশের বুকমার্ক চিহ্নে চাপ দিন।'
              : 'এই খোঁজে কোনো সূরা পাওয়া যায়নি।'}
          </p>
        ) : (
          <div style={{ marginTop: 8 }}>
            {filtered.map((s) => {
              const marked = bookmarks.includes(s.n)
              return (
                <div
                  key={s.n}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    minHeight: 52,
                    padding: '8px 0',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setSelected(s)}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      minHeight: 44,
                      padding: 0,
                      background: 'none',
                      border: 'none',
                      color: 'var(--text)',
                      font: 'inherit',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      className="muted"
                      style={{ minWidth: 32, fontSize: 15 }}
                    >
                      {bn(s.n)}
                    </span>
                    <span style={{ flex: 1 }}>
                      <span style={{ display: 'block', fontSize: 16 }}>
                        {s.bn}
                      </span>
                      <span
                        className="muted"
                        style={{ display: 'block', fontSize: 13 }}
                      >
                        {bn(s.ayahs)} আয়াত · {s.type}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={
                      marked
                        ? `${s.bn} বুকমার্ক থেকে সরান`
                        : `${s.bn} বুকমার্ক করুন`
                    }
                    aria-pressed={marked}
                    onClick={() => toggleBookmark(s.n)}
                    style={{
                      minWidth: 44,
                      minHeight: 44,
                      display: 'grid',
                      placeItems: 'center',
                      background: 'none',
                      border: 'none',
                      color: marked
                        ? 'var(--accent-ink)'
                        : 'var(--muted)',
                      cursor: 'pointer',
                    }}
                  >
                    <Icon name="bookmark" size={20} filled={marked} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
