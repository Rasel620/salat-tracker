import { useEffect, useMemo, useRef, useState } from 'react'
import { SURAHS } from '../lib/quranData'
import type { Surah } from '../lib/quranData'
import { FALLBACK_AYAH } from '../lib/quranFallback'
import type { FallbackAyah } from '../lib/quranFallback'
import { BN_TRANSLIT, hasBnTranslit } from '../lib/quranTranslitBn'
import { toBanglaDigits } from '../lib/storage'
import Icon from '../components/Icon'

const bn = (n: number) => toBanglaDigits(String(n))
const CACHE_KEY = (n: number) => `salat-tracker-quran-v2-${n}`
const BOOKMARKS_KEY = 'salat-tracker-quran-bookmarks'
const LAYERS_KEY = 'salat-tracker-quran-layers'
const TR_SCRIPT_KEY = 'salat-tracker-quran-tr-script'

/** উচ্চারণের অক্ষর: 'bn' বাংলা, 'la' লাতিন। ডিফল্ট বাংলা। */
type TrScript = 'bn' | 'la'

function loadTrScript(): TrScript {
  try {
    return localStorage.getItem(TR_SCRIPT_KEY) === 'la' ? 'la' : 'bn'
  } catch {
    return 'bn'
  }
}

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

const PROGRESS_KEY = 'salat-tracker-quran-progress'

/** প্রতি সূরার শেষ-পড়া আয়াত: { [সূরা নম্বর]: { ayah, at } }। */
interface QuranProgress {
  ayah: number
  at: number
}

function loadProgress(): Record<number, QuranProgress> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return {}
    const out: Record<number, QuranProgress> = {}
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const n = Number(k)
      if (
        Number.isFinite(n) &&
        typeof v === 'object' &&
        v !== null &&
        typeof (v as QuranProgress).ayah === 'number' &&
        typeof (v as QuranProgress).at === 'number'
      ) {
        out[n] = {
          ayah: (v as QuranProgress).ayah,
          at: (v as QuranProgress).at,
        }
      }
    }
    return out
  } catch {
    return {}
  }
}

function persistProgress(p: Record<number, QuranProgress>) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p))
  } catch {
    /* স্টোরেজ না থাকলেও পড়া যাবে */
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
 * হয় না। অনুবাদ: bn.bengali (মুহিউদ্দিন খান)। উচ্চারণ: ছোট ১১টি সূরায়
 * (১ ও ১০৫–১১৪) বাংলা অক্ষরেও আছে — ছাপা কুরআনের প্রচলিত উচ্চারণ থেকে
 * হুবহু নেওয়া (বাংলা উচ্চারণের কোনো বিশ্বস্ত অনলাইন API নেই); বাকি
 * সূরাগুলোতে উচ্চারণ লাতিন অক্ষরে (en.transliteration)।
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
  const [trScript, setTrScript] = useState<TrScript>(loadTrScript)

  /** উচ্চারণের অক্ষর বদলান (পছন্দ ডিভাইসে সংরক্ষিত থাকে)। */
  const chooseTrScript = (s: TrScript) => {
    setTrScript(s)
    try {
      localStorage.setItem(TR_SCRIPT_KEY, s)
    } catch {
      /* পছন্দ না থাকলেও পড়া যাবে */
    }
  }
  const [progress, setProgress] =
    useState<Record<number, QuranProgress>>(loadProgress)
  /** খোলা সূরায় যে আয়াতে ফিরতে হবে (null = শুরু থেকে)। */
  const [resumeTarget, setResumeTarget] = useState<number | null>(null)
  const [showResumeBanner, setShowResumeBanner] = useState(false)
  const [highlightAyah, setHighlightAyah] = useState<number | null>(null)
  const ayahRefs = useRef<(HTMLElement | null)[]>([])
  const lastScrollSaveRef = useRef(0)

  /** এখন স্ক্রিনের ওপরে থাকা আয়াতটি বের করে শেষ-পড়া হিসেবে সংরক্ষণ। */
  const saveCurrentPosition = () => {
    if (!selected || !ayahs) return
    let topIdx = -1
    for (let i = 0; i < ayahRefs.current.length; i++) {
      const el = ayahRefs.current[i]
      if (!el) continue
      const r = el.getBoundingClientRect()
      if (r.bottom > 100 && r.top < window.innerHeight) {
        topIdx = i
        break
      }
    }
    if (topIdx < 0) return
    if (topIdx === ayahs.length - 1) {
      // শেষ আয়াত পর্যন্ত পড়া হয়েছে — এই সূরার সংরক্ষিত অবস্থান মুছে ফেলি।
      setProgress((prev) => {
        if (!(selected.n in prev)) return prev
        const next = { ...prev }
        delete next[selected.n]
        persistProgress(next)
        return next
      })
      return
    }
    const ayahNo = topIdx + 1
    setProgress((prev) => {
      const cur = prev[selected.n]?.ayah ?? 0
      if (ayahNo <= cur) return prev
      const next = { ...prev, [selected.n]: { ayah: ayahNo, at: Date.now() } }
      persistProgress(next)
      return next
    })
  }

  const openSurah = (s: Surah) => {
    ayahRefs.current = []
    setShowResumeBanner(false)
    setHighlightAyah(null)
    setResumeTarget(progress[s.n]?.ayah ?? null)
    setSelected(s)
  }

  const startFromTop = () => {
    if (!selected) return
    setProgress((prev) => {
      if (!(selected.n in prev)) return prev
      const next = { ...prev }
      delete next[selected.n]
      persistProgress(next)
      return next
    })
    setResumeTarget(null)
    setShowResumeBanner(false)
    setHighlightAyah(null)
    window.scrollTo({ top: 0 })
  }

  const goBackToList = () => {
    saveCurrentPosition()
    setSelected(null)
    setResumeTarget(null)
    setShowResumeBanner(false)
    setHighlightAyah(null)
  }

  /** সবচেয়ে সম্প্রতি পড়া সূরা (তালিকার ওপরে "আবার পড়ুন" কার্ডের জন্য)। */
  const lastRead = useMemo(() => {
    const entries = Object.entries(progress)
    if (entries.length === 0) return null
    entries.sort((a, b) => b[1].at - a[1].at)
    const [n, p] = entries[0]
    const s = SURAHS.find((x) => x.n === Number(n))
    return s ? { surah: s, ayah: p.ayah } : null
  }, [progress])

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

  // পড়ার সময় স্ক্রল করলে ওপরের আয়াতটি (থ্রটলসহ) সংরক্ষণ।
  useEffect(() => {
    if (!selected || !ayahs) return
    const onScroll = () => {
      const now = Date.now()
      if (now - lastScrollSaveRef.current < 400) return
      lastScrollSaveRef.current = now
      saveCurrentPosition()
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
    // saveCurrentPosition ইচ্ছাকৃতভাবে deps-এ নেই — selected/ayahs বদলালে নতুন করে বসে।
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, ayahs])

  // সূরা খুললে: সংরক্ষিত আয়াতে ঝাঁপ দিন (বা শুরুতে যান)।
  useEffect(() => {
    if (!selected || !ayahs) return
    if (resumeTarget == null) {
      window.scrollTo({ top: 0 })
      return
    }
    const el = ayahRefs.current[resumeTarget - 1]
    if (!el) return
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: 'auto', block: 'start' })
      window.scrollBy(0, -72)
      setHighlightAyah(resumeTarget)
      setShowResumeBanner(true)
      window.setTimeout(() => setHighlightAyah(null), 2600)
    })
  }, [selected, ayahs, resumeTarget])

  if (selected) {
    return (
      <div className="page-stack">
        <section className="card">
          <button
            type="button"
            className="btn-mini"
            style={{ minHeight: 44 }}
            onClick={goBackToList}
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
          {layers.tr && hasBnTranslit(selected.n) && (
            <div
              className="q-tr-script"
              role="group"
              aria-label="উচ্চারণের অক্ষর"
            >
              <button
                type="button"
                className={`q-tr-script-btn ${trScript === 'bn' ? 'active' : ''}`}
                aria-pressed={trScript === 'bn'}
                onClick={() => chooseTrScript('bn')}
              >
                বাংলা
              </button>
              <button
                type="button"
                className={`q-tr-script-btn ${trScript === 'la' ? 'active' : ''}`}
                aria-pressed={trScript === 'la'}
                onClick={() => chooseTrScript('la')}
              >
                Latin
              </button>
            </div>
          )}
          {layers.tr && !hasBnTranslit(selected.n) && (
            <p className="q-tr-note">
              এই সূরায় বাংলা উচ্চারণ এখনো নেই — শুধু ছোট সূরাগুলোতে আছে।
            </p>
          )}
          {showResumeBanner && resumeTarget != null && (
            <div className="q-resume-banner" role="status">
              <span>আপনি আয়াত {bn(resumeTarget)} পর্যন্ত পড়েছিলেন</span>
              <button
                type="button"
                className="q-resume-start"
                onClick={startFromTop}
              >
                শুরু থেকে পড়ুন
              </button>
            </div>
          )}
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
              {ayahs.map((a, i) => {
                const bnTr = hasBnTranslit(selected.n)
                  ? BN_TRANSLIT[selected.n]?.[i]
                  : undefined
                const trText =
                  trScript === 'bn' && bnTr ? bnTr : a.tr
                return (
                  <article
                    key={i}
                    ref={(el) => {
                      ayahRefs.current[i] = el
                    }}
                    className={`q-ayah-card${highlightAyah === i + 1 ? ' q-resumed' : ''}`}
                  >
                    <span className="q-ayah-num" aria-label={`আয়াত ${i + 1}`}>
                      {bn(i + 1)}
                    </span>
                    {layers.ar && (
                      <p className="q-ar" dir="rtl" lang="ar">
                        {a.ar}
                      </p>
                    )}
                    {layers.tr && trText && (
                      <p className="q-tr">
                        <span className="q-tr-label">উচ্চারণ</span> {trText}
                      </p>
                    )}
                    {layers.bn && <p className="q-bn">{a.bn}</p>}
                  </article>
                )
              })}
              <p className="q-credit">
                আরবি: Tanzil.net · অনুবাদ: মুহিউদ্দিন খান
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
          সূরা খুঁজে পড়ুন — আরবি, উচ্চারণ ও বাংলা অনুবাদসহ।
        </p>
        {lastRead && (
          <button
            type="button"
            className="q-resume-card"
            onClick={() => openSurah(lastRead.surah)}
            aria-label={`${lastRead.surah.bn} আবার পড়ুন — আয়াত ${lastRead.ayah} থেকে`}
          >
            <span className="q-resume-ic" aria-hidden>
              <Icon name="book-open" size={20} />
            </span>
            <span style={{ flex: 1, textAlign: 'left' }}>
              <span className="q-resume-title">আবার পড়ুন</span>
              <span className="q-resume-sub">
                {lastRead.surah.bn} · আয়াত {bn(lastRead.ayah)} পর্যন্ত
                পড়েছেন
              </span>
            </span>
            <Icon name="arrow-right" size={18} />
          </button>
        )}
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
                    onClick={() => openSurah(s)}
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
