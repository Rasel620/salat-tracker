import { useMemo, useState } from 'react'
import { DUAS, SURAS, ZIKIRS } from '../lib/types'
import { getBookmarks, saveBookmarks, toBanglaDigits } from '../lib/storage'
import Icon from './Icon'

const CATS: Record<string, string> = {
  'ঘুম থেকে ওঠার দোয়া': 'সকাল-সন্ধ্যা',
  'খাবার আগে': 'দৈনন্দিন',
  'খাবার পরে': 'দৈনন্দিন',
  'মসজিদে প্রবেশের দোয়া': 'নামাজের পর',
  'মসজিদ থেকে বের হওয়ার দোয়া': 'নামাজের পর',
  'ঘরে প্রবেশের দোয়া': 'দৈনন্দিন',
  'সফরের দোয়া': 'দৈনন্দিন',
  'আয়াতুল কুরসি (সংক্ষেপে পরিচিতি)': 'নামাজের পর',
  'মা-বাবার জন্য দোয়া': 'কুরআনিক দোয়া',
  'জ্ঞান বৃদ্ধির দোয়া': 'কুরআনিক দোয়া',
  'বিপদে ধৈর্যের দোয়া': 'কুরআনিক দোয়া',
  'ঘুমানোর দোয়া': 'সকাল-সন্ধ্যা',
}

const ALL_CATS = ['সব', 'সকাল-সন্ধ্যা', 'নামাজের পর', 'দৈনন্দিন', 'কুরআনিক দোয়া', 'বুকমার্ক']

export default function DuaLibrary() {
  const [open, setOpen] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState('সব')
  const [fontSize, setFontSize] = useState(24)
  const [bookmarks, setBookmarks] = useState<string[]>(() => getBookmarks())

  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000)
  const duaOfDay = DUAS[dayOfYear % DUAS.length]

  const toggleBookmark = (title: string) => {
    const next = bookmarks.includes(title) ? bookmarks.filter((b) => b !== title) : [...bookmarks, title]
    setBookmarks(next)
    saveBookmarks(next)
  }

  const filtered = useMemo(() => {
    const q = query.trim()
    return DUAS.map((d, i) => ({ ...d, i })).filter((d) => {
      if (cat === 'বুকমার্ক' && !bookmarks.includes(d.title)) return false
      if (cat !== 'সব' && cat !== 'বুকমার্ক' && CATS[d.title] !== cat) return false
      if (q && !(d.title.includes(q) || d.arabic.includes(q) || d.translit.includes(q) || d.meaning.includes(q))) return false
      return true
    })
  }, [query, cat, bookmarks])

  return (
    <div>
      <section className="dua-day">
        <h2 className="h2-icon"><Icon name="hands-dua" size={20} /> আজকের দোয়া</h2>
        <div style={{ fontWeight: 700, fontSize: 17 }}>{duaOfDay.title}</div>
        <p className="dua-ar" style={{ fontSize }}>{duaOfDay.arabic}</p>
        <p style={{ margin: '4px 0' }}><strong>উচ্চারণ:</strong> {duaOfDay.translit}</p>
        <p style={{ margin: '4px 0 0' }}><strong>অর্থ:</strong> {duaOfDay.meaning}</p>
      </section>

      <section className="card">
        <h2>দোয়া লাইব্রেরি</h2>
        <div className="dua-search">
          <span className="search-ic" aria-hidden><Icon name="search" size={18} /></span>
          <input
            type="search"
            value={query}
            placeholder="দোয়া খুঁজুন… (বাংলা / আরবি)"
            aria-label="দোয়া খুঁজুন"
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="font-row">
          <span>আরবি অক্ষর</span>
          <input type="range" min={18} max={34} value={fontSize} aria-label="আরবি অক্ষরের আকার" onChange={(e) => setFontSize(Number(e.target.value))} />
          <span>{toBanglaDigits(String(fontSize))}px</span>        </div>
        <div className="cat-chips">
          {ALL_CATS.map((c) => (
            <button key={c} type="button" className={`cat-chip ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="dua-list">
          {filtered.length === 0 && <p className="muted">কোনো দোয়া পাওয়া যায়নি — অন্য শব্দে খুঁজে দেখুন।</p>}
          {filtered.map((d) => (
            <div key={d.title} className="dua-item">
              {/* Outer is a div, not a <button>: the bookmark is a real
                  button, and a button inside a button is invalid HTML. */}
              <div
                className="dua-head"
                role="button"
                tabIndex={0}
                onClick={() => setOpen(open === d.i ? null : d.i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setOpen(open === d.i ? null : d.i)
                  }
                }}
              >
                <span>{d.title} <span className="muted" style={{ fontWeight: 400 }}>· {CATS[d.title]}</span></span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <button
                    type="button"
                    className={`bookmark-btn ${bookmarks.includes(d.title) ? 'on' : ''}`}
                    aria-label="বুকমার্ক"
                    aria-pressed={bookmarks.includes(d.title)}
                    onClick={(e) => { e.stopPropagation(); toggleBookmark(d.title) }}
                  >
                    <Icon name="star" size={19} filled={bookmarks.includes(d.title)} />
                  </button>
                  <span className="dua-chevron" aria-hidden>
                    <Icon name={open === d.i ? 'chevron-up' : 'chevron-down'} size={18} />
                  </span>
                </span>
              </div>
              {open === d.i && (
                <div className="dua-body">
                  <p className="dua-ar" style={{ fontSize }}>{d.arabic}</p>
                  <p><strong>উচ্চারণ:</strong> {d.translit}</p>
                  <p><strong>অর্থ:</strong> {d.meaning}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>সূরা গাইড</h2>
        <div className="sura-list">
          {SURAS.map((s) => (
            <div key={s.name} className="sura-item">
              <div className="sura-name">{s.name}</div>
              <div className="muted">{s.info}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>জিকিরের তালিকা</h2>
        <div className="sura-list">
          {ZIKIRS.map((z) => (
            <div key={z.id} className="sura-item">
              <div className="sura-name">{z.arabic} — {z.translit ?? z.bn}</div>
              <div className="muted">লক্ষ্য: {toBanglaDigits(String(z.target))} বার</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
