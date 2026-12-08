import { useMemo, useState } from 'react'
import { NAMES_99 } from '../lib/names99'
import { toBanglaDigits } from '../lib/storage'
import Icon from '../components/Icon'

const bn = (n: number) => toBanglaDigits(String(n))

function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0)
  return Math.floor((d.getTime() - start.getTime()) / 86400000)
}

/**
 * আল্লাহর ৯৯ নাম — Bangla transliteration + meaning only (no Arabic
 * script, per the standing rule). "আজকের নাম" rotates by day-of-year.
 */
export default function NamesPage() {
  const [query, setQuery] = useState('')
  const todayIdx = dayOfYear(new Date()) % NAMES_99.length
  const today = NAMES_99[todayIdx]

  const filtered = useMemo(() => {
    const q = query.trim()
    if (!q) return NAMES_99.map((n, i) => ({ ...n, idx: i }))
    return NAMES_99.map((n, i) => ({ ...n, idx: i })).filter(
      (n) => n.bn.includes(q) || n.meaning.includes(q),
    )
  }, [query])

  return (
    <div className="page-stack">
      <section className="card name-today">
        <div className="daily-head">
          <span className="daily-badge"><Icon name="sparkles" size={15} /> আজকের নাম · {bn(todayIdx + 1)}/৯৯</span>
        </div>
        <div className="name-today-name">{today.bn}</div>
        <div className="name-today-meaning">{today.meaning}</div>
        <p className="muted" style={{ margin: '10px 0 0' }}>
          প্রতিদিন একটি করে নাম শিখলে ৯৯ দিনে পুরো আসমাউল হুসনা মুখস্থের পথে এগিয়ে যাবেন, ইনশাআল্লাহ।
        </p>
      </section>

      <section className="card">
        <h2 className="h2-icon"><Icon name="sparkles" size={20} /> সব নাম (৯৯টি)</h2>
        <div className="dua-search">
          <span className="search-ic" aria-hidden><Icon name="search" size={18} /></span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="নাম বা অর্থ খুঁজুন… যেমন: দয়ালু"
            aria-label="নাম খুঁজুন"
          />
        </div>
        {filtered.length === 0 ? (
          <p className="muted" style={{ marginTop: 12 }}>এই খোঁজে কোনো নাম পাওয়া যায়নি।</p>
        ) : (
          <div className="names-list">
            {filtered.map((n) => (
              <div key={n.idx} className={`name-row ${n.idx === todayIdx ? 'today' : ''}`}>
                <span className="name-num">{bn(n.idx + 1)}</span>
                <span className="name-text">
                  <span className="name-bn">{n.bn}</span>
                  <span className="name-meaning">{n.meaning}</span>
                </span>
                {n.idx === todayIdx && <span className="name-badge">আজকের</span>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
