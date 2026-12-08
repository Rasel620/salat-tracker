import { useMemo, useState } from 'react'
import { HADITHS, HADITH_CATEGORIES } from '../lib/hadithData'
import { toBanglaDigits } from '../lib/storage'
import Icon from '../components/Icon'

const bn = (n: number) => toBanglaDigits(String(n))

function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0)
  return Math.floor((d.getTime() - start.getTime()) / 86400000)
}

/**
 * হাদিস — প্রসিদ্ধ সহিহ হাদিসের বাংলা অনুবাদ। "আজকের হাদিস" দিন অনুযায়ী
 * ঘোরে (NamesPage-এর মতো)। আরবি লিপি কোথাও নেই।
 */
export default function HadithPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('সবগুলো')

  const todayIdx = dayOfYear(new Date()) % HADITHS.length
  const today = HADITHS[todayIdx]

  const filtered = useMemo(() => {
    const q = query.trim()
    return HADITHS.filter((h) => {
      if (category !== 'সবগুলো' && h.category !== category) return false
      if (!q) return true
      return h.text.includes(q) || h.source.includes(q)
    })
  }, [query, category])

  return (
    <div className="page-stack">
      <section className="card name-today">
        <div className="daily-head">
          <span className="daily-badge">
            <Icon name="sparkles" size={15} /> আজকের হাদিস · {bn(todayIdx + 1)}/
            {bn(HADITHS.length)}
          </span>
        </div>
        <p
          style={{
            fontSize: 17,
            lineHeight: 1.8,
            margin: '8px 0 0',
            textAlign: 'left',
          }}
        >
          {today.text}
        </p>
        <p className="muted" style={{ margin: '10px 0 0', textAlign: 'left' }}>
          {today.source} · {today.category}
        </p>
      </section>

      <section className="card">
        <h2 className="h2-icon"><Icon name="bookmark" size={20} /> সব হাদিস ({bn(HADITHS.length)}টি)</h2>
        <div className="dua-search">
          <span className="search-ic" aria-hidden>
            <Icon name="search" size={18} />
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="হাদিস বা উৎস খুঁজুন… যেমন: নিয়ত"
            aria-label="হাদিস খুঁজুন"
          />
        </div>
        <div className="cat-chips" role="group" aria-label="বিষয়">
          {['সবগুলো', ...HADITH_CATEGORIES].map((c) => (
            <button
              key={c}
              type="button"
              className={`cat-chip ${category === c ? 'active' : ''}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <p className="muted" style={{ marginTop: 12 }}>
            এই খোঁজে কোনো হাদিস পাওয়া যায়নি — অন্য শব্দে খুঁজে দেখুন।
          </p>
        ) : (
          <div style={{ marginTop: 8 }}>
            {filtered.map((h) => (
              <article
                key={h.id}
                style={{
                  padding: '12px 0',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: 16,
                    lineHeight: 1.8,
                  }}
                >
                  {h.text}
                </p>
                <p
                  className="muted"
                  style={{ margin: '8px 0 0', fontSize: 13 }}
                >
                  {h.source} · {h.category}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
