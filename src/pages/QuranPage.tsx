import { useEffect, useMemo, useState } from 'react'
import { FALLBACK_TRANSLATIONS, SURAHS } from '../lib/quranData'
import type { Surah } from '../lib/quranData'
import { toBanglaDigits } from '../lib/storage'
import Icon from '../components/Icon'

const bn = (n: number) => toBanglaDigits(String(n))
const CACHE_KEY = (n: number) => `salat-tracker-quran-${n}`
const BOOKMARKS_KEY = 'salat-tracker-quran-bookmarks'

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

interface AyahResponse {
  data?: { ayahs?: { text?: string }[] }
}

/**
 * কুরআন — ১১৪ সূরার তালিকা + বাংলা অনুবাদে পড়ার ভিউ।
 * অনুবাদ alquran.cloud `bn.bengali` edition থেকে আসে; ইন্টারনেট না থাকলে
 * ছোট সূরাগুলোর জন্য সংরক্ষিত অনুবাদ দেখানো হয়। আরবি লিপি কোথাও নেই।
 */
export default function QuranPage() {
  const [query, setQuery] = useState('')
  const [onlyBookmarks, setOnlyBookmarks] = useState(false)
  const [bookmarks, setBookmarks] = useState<number[]>(loadBookmarks)
  const [selected, setSelected] = useState<Surah | null>(null)
  const [ayahs, setAyahs] = useState<string[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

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
        return Array.isArray(parsed) &&
          parsed.every((x) => typeof x === 'string')
          ? (parsed as string[])
          : null
      } catch {
        return null
      }
    })()
    if (cached) {
      setAyahs(cached)
      return
    }
    const fallback = FALLBACK_TRANSLATIONS[selected.n]
    setLoading(true)
    fetch(`https://api.alquran.cloud/v1/surah/${selected.n}/bn.bengali`)
      .then((res) => {
        if (!res.ok) throw new Error('fetch failed')
        return res.json() as Promise<AyahResponse>
      })
      .then((data) => {
        if (cancelled) return
        const texts = (data.data?.ayahs ?? [])
          .map((a) => a.text ?? '')
          .filter((t) => t.length > 0)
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
            {bn(selected.ayahs)} আয়াত · {selected.type} · বাংলা অনুবাদ
          </p>
          {loading && <p className="muted">অনুবাদ লোড হচ্ছে…</p>}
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
              {ayahs.map((text, i) => (
                <p
                  key={i}
                  style={{
                    display: 'flex',
                    gap: 10,
                    margin: '0 0 14px',
                    lineHeight: 1.8,
                    fontSize: 16,
                  }}
                >
                  <span
                    className="muted"
                    style={{ flexShrink: 0, minWidth: 28 }}
                  >
                    {bn(i + 1)}
                  </span>
                  <span>{text}</span>
                </p>
              ))}
              {FALLBACK_TRANSLATIONS[selected.n] &&
                ayahs === FALLBACK_TRANSLATIONS[selected.n] && (
                  <p className="muted" style={{ fontSize: 13 }}>
                    অফলাইন অনুবাদ দেখানো হচ্ছে — ইন্টারনেট পেলে সর্বশেষ
                    অনুবাদ লোড হবে।
                  </p>
                )}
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
          সূরা খুঁজে পড়ুন — বাংলা অনুবাদসহ। বুকমার্ক করা সূরা পরে দ্রুত খুঁজে
          পাবেন।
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
