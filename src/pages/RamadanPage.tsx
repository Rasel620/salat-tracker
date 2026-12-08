import { useEffect, useMemo, useState } from 'react'
import type { PrayerTimes } from '../lib/types'
import { formatCountdown, toMinutes } from '../lib/prayerApi'
import {
  dateKey,
  formatTime12,
  getRamadan,
  saveRamadan,
  toBanglaDigits,
  type RamadanState,
} from '../lib/storage'
import Icon from '../components/Icon'

const bn = (n: number) => toBanglaDigits(String(n))

interface Props {
  times: PrayerTimes | null
}

function atTime(base: Date, hhmm: string, addDays = 0): Date {
  const t = new Date(base)
  t.setDate(t.getDate() + addDays)
  const mins = toMinutes(hhmm)
  t.setHours(Math.floor(mins / 60), mins % 60, 0, 0)
  return t
}

/**
 * রমজান — Sehri end (Imsak) & Iftar (Maghrib) with a live countdown,
 * a per-day fasting tracker over the current month, and Tarabi rakat.
 * The section is available all year; during Hijri month 9 it is
 * highlighted as active Ramadan.
 */
export default function RamadanPage({ times }: Props) {
  const [state, setState] = useState<RamadanState>(() => getRamadan())
  const [selected, setSelected] = useState<string>(() => dateKey())
  const [, setNowTick] = useState(Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const update = (next: RamadanState) => {
    setState(next)
    saveRamadan(next)
  }

  const now = new Date()
  const sehriEnd = times ? times.imsak || times.fajr : null
  const iftar = times?.maghrib ?? null
  const isRamadan = times?.hijriMonth === 9

  let countdown: { label: string; target: Date } | null = null
  if (sehriEnd && iftar) {
    if (now < atTime(now, sehriEnd)) {
      countdown = { label: 'সেহরি শেষ হতে বাকি', target: atTime(now, sehriEnd) }
    } else if (now < atTime(now, iftar)) {
      countdown = { label: 'ইফতার হতে বাকি', target: atTime(now, iftar) }
    } else {
      countdown = { label: 'আগামী সেহরি শেষ হতে বাকি', target: atTime(now, sehriEnd, 1) }
    }
  }

  // Current Gregorian month grid for the fasting tracker.
  const grid = useMemo(() => {
    const y = now.getFullYear()
    const m = now.getMonth()
    const daysInMonth = new Date(y, m + 1, 0).getDate()
    const cells: { key: string; day: number; future: boolean }[] = []
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(y, m, d)
      cells.push({ key: dateKey(dt), day: d, future: dt.getTime() > new Date(y, now.getMonth(), now.getDate(), 23, 59).getTime() })
    }
    return cells
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const monthName = now.toLocaleDateString('bn-BD', { month: 'long', year: 'numeric' })
  const fastingCount = grid.filter((c) => state.fasting[c.key]).length
  const selFasting = !!state.fasting[selected]
  const selTarabi = state.tarabi[selected] ?? 0
  const selDateLabel = new Date(`${selected}T12:00:00`).toLocaleDateString('bn-BD', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <div className="page-stack">
      {isRamadan && (
        <div className="ramadan-banner"><Icon name="moon" size={20} /> রমজান চলছে — আলহামদুলিল্লাহ। আল্লাহ আমাদের রোজা ও ইবাদত কবুল করুন</div>
      )}

      <section className="card">
        <h2 className="h2-icon"><Icon name="sunrise" size={20} /> সেহরি ও ইফতার</h2>
        {times && sehriEnd && iftar ? (
          <>
            <div className="next-times ramadan-times">
              <div className="ramadan-box">
                <div className="ramadan-label">সেহরি শেষ</div>
                <div className="ramadan-time">{formatTime12(sehriEnd)}</div>
              </div>
              <div className="ramadan-box">
                <div className="ramadan-label">ইফতার</div>
                <div className="ramadan-time">{formatTime12(iftar)}</div>
              </div>
            </div>
            {countdown && (
              <div className="ramadan-count">
                {countdown.label}: <strong>{toBanglaDigits(formatCountdown(countdown.target.getTime() - now.getTime()))}</strong>
              </div>
            )}
            <p className="muted">সেহরি শেষ = ইমসাকের সময় (এর পর আর খাওয়া যায় না)। ইফতার = মাগরিবের ওয়াক্ত।</p>
          </>
        ) : (
          <p className="muted">সময় আনছি… ইন্টারনেট সংযোগ লাগতে পারে।</p>
        )}
      </section>

      <section className="card">
        <h2>রোজার হিসাব · {monthName}</h2>
        <p className="muted">
          এই মাসে {bn(fastingCount)} দিন রোজা mark করা হয়েছে। একটি দিন বেছে নিন, তারপর
          নিচে রোজা ও তারাবি লিখুন।
        </p>
        <div className="fast-grid">
          {grid.map((c) => (
            <button
              key={c.key}
              type="button"
              disabled={c.future}
              className={`fast-cell ${state.fasting[c.key] ? 'on' : ''} ${selected === c.key ? 'sel' : ''}`}
              onClick={() => setSelected(c.key)}
              aria-pressed={!!state.fasting[c.key]}
              aria-label={`${bn(c.day)} তারিখ${state.fasting[c.key] ? ', রোজা রাখা হয়েছে' : ''}`}
            >
              {bn(c.day)}
              {state.fasting[c.key] && <span className="fast-check" aria-hidden>✓</span>}
            </button>
          ))}
        </div>

        <div className="fast-editor">
          <div className="fast-editor-date">{selDateLabel}</div>
          <button
            type="button"
            className={`toggle-btn ${selFasting ? 'on' : ''}`}
            aria-pressed={selFasting}
            onClick={() => update({ ...state, fasting: { ...state.fasting, [selected]: !selFasting } })}
          >
            {selFasting ? (
              <>
                <span className="toggle-state">আবার ট্যাপ করলে উঠে যাবে</span>
                <span className="toggle-action"><Icon name="check" size={17} /> রোজা রাখা হয়েছে</span>
              </>
            ) : (
              <>
                <span className="toggle-state">রোজা mark করা হয়নি</span>
                <span className="toggle-action"><Icon name="circle" size={17} /> রোজা রেখেছি</span>
              </>
            )}
          </button>
          <div className="tarabi-row">
            <span className="tarabi-label">তারাবি (রাকাত)</span>
            <span className="stepper">
              <button type="button" className="step-btn" aria-label="তারাবি কমান"
                onClick={() => update({ ...state, tarabi: { ...state.tarabi, [selected]: Math.max(0, selTarabi - 2) } })}><Icon name="minus" size={19} /></button>
              <span className="step-val">{bn(selTarabi)}</span>
              <button type="button" className="step-btn" aria-label="তারাবি বাড়ান"
                onClick={() => update({ ...state, tarabi: { ...state.tarabi, [selected]: Math.min(20, selTarabi + 2) } })}><Icon name="plus" size={19} /></button>
            </span>
          </div>
          <p className="muted" style={{ margin: 0 }}>তারাবি ২ রাকাত করে বাড়ে-কমে, সর্বোচ্চ ২০ রাকাত।</p>
        </div>
      </section>
    </div>
  )
}
