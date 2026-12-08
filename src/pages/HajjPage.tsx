import { useEffect, useState } from 'react'
import { HAJJ_DAYS, HAJJ_DUAS, PACKING, UMRAH_STEPS } from '../lib/hajjData'
import { toBanglaDigits } from '../lib/storage'
import Icon from '../components/Icon'

const PACKING_KEY = 'salat-tracker-hajj-packing'

type Tab = 'umrah' | 'hajj'

function loadPacking(): number[] {
  try {
    const raw = localStorage.getItem(PACKING_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((v) => Number(v))
      .filter((n) => Number.isInteger(n) && n >= 0 && n < PACKING.length)
  } catch {
    return []
  }
}

export default function HajjPage() {
  const [tab, setTab] = useState<Tab>('umrah')
  const [checked, setChecked] = useState<number[]>([])

  useEffect(() => {
    setChecked(loadPacking())
  }, [])

  const saveChecked = (next: number[]) => {
    setChecked(next)
    try {
      localStorage.setItem(PACKING_KEY, JSON.stringify(next))
    } catch {
      // storage unavailable — checklist still works for this session
    }
  }

  const toggle = (i: number) => {
    if (checked.includes(i)) {
      saveChecked(checked.filter((x) => x !== i))
    } else {
      saveChecked([...checked, i])
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h2>
          <Icon name="kaaba" size={20} /> হজ্জ ও উমরাহ গাইড
        </h2>
        <p className="muted" style={{ margin: '8px 0 0' }}>
          এটি একটি সাধারণ গাইড — বিস্তারিত মাসআলা জানতে আলেমের পরামর্শ নিন।
        </p>
        <div className="range-switch" style={{ marginTop: 16 }} role="tablist" aria-label="গাইড বাছুন">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'umrah'}
            className={tab === 'umrah' ? 'active' : ''}
            onClick={() => setTab('umrah')}
          >
            উমরাহ
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'hajj'}
            className={tab === 'hajj' ? 'active' : ''}
            onClick={() => setTab('hajj')}
          >
            হজ্জ
          </button>
        </div>
      </section>

      {tab === 'umrah' && (
        <section className="card">
          <h2>উমরাহর ধাপসমূহ</h2>
          <div className="log-options">
            {UMRAH_STEPS.map((s, i) => (
              <div key={s.title} className="log-opt" style={{ cursor: 'default', alignItems: 'flex-start' }}>
                <span className="opt-icon" aria-hidden>
                  <span style={{ fontWeight: 700 }}>{toBanglaDigits(String(i + 1))}</span>
                </span>
                <span>
                  <strong>{s.title}</strong>
                  <small>{s.desc}</small>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'hajj' && (
        <section className="card">
          <h2>হজের দিনপঞ্জি</h2>
          <div className="log-options">
            {HAJJ_DAYS.map((d) => (
              <div key={d.day + d.title} className="log-opt" style={{ cursor: 'default', alignItems: 'flex-start' }}>
                <span className="opt-icon" aria-hidden>
                  <Icon name="calendar" size={18} />
                </span>
                <span>
                  <strong>
                    {d.day} · {d.title}
                  </strong>
                  <small>{d.desc}</small>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <h2>
          <Icon name="hands-dua" size={20} /> দোয়া
        </h2>
        <div className="log-options">
          {HAJJ_DUAS.map((d) => (
            <div key={d.title} className="log-opt" style={{ cursor: 'default', alignItems: 'flex-start' }}>
              <span className="opt-icon" aria-hidden>
                <Icon name="hands-dua" size={18} />
              </span>
              <span>
                <strong>{d.title}</strong>
                <small>{d.bn}</small>
                <small>অর্থ: {d.meaning}</small>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <h2 style={{ margin: 0 }}>প্যাকিং চেকলিস্ট</h2>
          <button type="button" className="btn-ghost" onClick={() => saveChecked([])}>
            সব আনচেক
          </button>
        </div>
        <p className="muted" style={{ margin: '8px 0 0' }}>
          প্রস্তুত: {toBanglaDigits(String(checked.length))}/{toBanglaDigits(String(PACKING.length))}টি
        </p>
        <div className="log-options">
          {PACKING.map((item, i) => {
            const done = checked.includes(i)
            return (
              <button
                key={item}
                type="button"
                className={`log-opt ${done ? 'active' : ''}`}
                style={{ minHeight: 48, textAlign: 'left' }}
                onClick={() => toggle(i)}
                aria-pressed={done}
              >
                <span className="opt-icon" aria-hidden>
                  <Icon name={done ? 'check' : 'circle'} size={18} />
                </span>
                <span style={done ? { textDecoration: 'line-through', opacity: 0.7 } : undefined}>{item}</span>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
