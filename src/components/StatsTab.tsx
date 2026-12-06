import { useMemo, useState } from 'react'
import type { DayLog } from '../lib/types'
import { PRAYERS } from '../lib/types'
import { dateKey, getAllDays, toBanglaDigits } from '../lib/storage'
import Icon from './Icon'

function countPrayed(log: DayLog | undefined): number {
  if (!log) return 0
  return (Object.values(log.prayers) as string[]).filter((s) => s === 'jamaat' || s === 'eka').length
}

// Score: jamaat 20, eka 15, qaza 8, missed/hoyni 0 per prayer → /100 per day.
function dayScore(log: DayLog | undefined): number {
  if (!log) return 0
  let s = 0
  for (const v of Object.values(log.prayers) as string[]) {
    if (v === 'jamaat') s += 20
    else if (v === 'eka') s += 15
    else if (v === 'qaza') s += 8
  }
  if (log.tahajjud) s += 5
  // 5 x jamaat (20) = 100, + tahajjud 5 = 105: cap at 100 so the score
  // never exceeds its "/100" label (and the score ring math stays sane).
  return Math.min(100, s)
}

function scoreLabel(score: number): string {
  if (score >= 90) return 'চমৎকার'
  if (score >= 70) return 'খুব ভালো'
  if (score >= 50) return 'ভালো চলছে'
  if (score >= 25) return 'শুরু হয়েছে'
  return 'আজ শুরু করুন'
}

const BADGES = [
  { days: 7, label: '৭ দিনের স্ট্রিক' },
  { days: 14, label: '১৪ দিনের স্ট্রিক' },
  { days: 30, label: '৩০ দিনের স্ট্রিক' },
  { days: 100, label: '১০০ দিনের স্ট্রিক' },
]

export default function StatsTab() {
  const [range, setRange] = useState<7 | 30>(7)
  const all = useMemo(() => getAllDays(), [])
  const days = useMemo(() => {
    const list: { date: string; log?: DayLog }[] = []
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = dateKey(d)
      list.push({ date: key, log: all[key] })
    }
    return list
  }, [range, all])

  const totalSlots = range * 5
  const prayed = days.reduce((s, d) => s + countPrayed(d.log), 0)
  const jamaat = days.reduce(
    (s, d) => s + (Object.values(d.log?.prayers ?? {}) as string[]).filter((v) => v === 'jamaat').length,
    0,
  )
  const qaza = days.reduce(
    (s, d) => s + (Object.values(d.log?.prayers ?? {}) as string[]).filter((v) => v === 'qaza').length,
    0,
  )
  const tahajjudDays = days.filter((d) => d.log?.tahajjud).length
  const pct = totalSlots ? Math.round((prayed / totalSlots) * 100) : 0
  const jamaatPct = prayed ? Math.round((jamaat / prayed) * 100) : 0
  const avgScore = days.length ? Math.round(days.reduce((s, d) => s + dayScore(d.log), 0) / days.length) : 0

  // Current + best streak: consecutive days with 5/5.
  const streakInfo = useMemo(() => {
    let current = 0
    let best = 0
    let run = 0
    for (let i = 120; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const log = all[dateKey(d)]
      if (countPrayed(log) >= 5) {
        run++
        best = Math.max(best, run)
        if (i === 0 || (i <= 1 && countPrayed(all[dateKey(new Date())]) < 5)) current = run
      } else {
        run = 0
      }
    }
    // Today unfinished: current streak counts up to yesterday.
    if (countPrayed(all[dateKey()]) < 5) {
      let c = 0
      for (let i = 1; i < 120; i++) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        if (countPrayed(all[dateKey(d)]) >= 5) c++
        else break
      }
      current = c
    }
    return { current, best }
  }, [all])

  // Month vs month (this month vs last month, prayed %)
  const monthPct = (offset: number) => {
    const now = new Date()
    const y = now.getFullYear()
    const m = now.getMonth() - offset
    const first = new Date(y, m, 1)
    const last = new Date(y, m + 1, 0)
    let slots = 0
    let done = 0
    for (let d = new Date(first); d <= last && d <= now; d.setDate(d.getDate() + 1)) {
      slots += 5
      done += countPrayed(all[dateKey(d)])
    }
    return slots ? Math.round((done / slots) * 100) : 0
  }
  const thisMonth = monthPct(0)
  const lastMonth = monthPct(1)

  // Radar: 5-prayer pentagon, radius = prayed % per prayer.
  const radar = PRAYERS.map((p, i) => {
    const n = days.filter((d) => {
      const s = d.log?.prayers[p.key]
      return s === 'jamaat' || s === 'eka'
    }).length
    return { bn: p.bn, pct: days.length ? n / days.length : 0, angle: (Math.PI * 2 * i) / 5 - Math.PI / 2 }
  })
  const radarPoint = (r: number, angle: number) => {
    const cx = 110
    const cy = 105
    return `${cx + r * 80 * Math.cos(angle)},${cy + r * 80 * Math.sin(angle)}`
  }
  const radarOuter = radar.map((r) => radarPoint(1, r.angle)).join(' ')
  const radarInner = radar.map((r) => radarPoint(Math.max(0.06, r.pct), r.angle)).join(' ')

  const maxBar = 5

  return (
    <div>
      <div className="range-switch">
        <button type="button" className={range === 7 ? 'active' : ''} onClick={() => setRange(7)}>গত ৭ দিন</button>
        <button type="button" className={range === 30 ? 'active' : ''} onClick={() => setRange(30)}>গত ৩০ দিন</button>
      </div>

      <section className="card">
        <h2>আমার স্কোর</h2>
        <div className="score-wrap">
          <div className="score-ring">
            <svg width="110" height="110" viewBox="0 0 110 110" role="img" aria-label={`গড় স্কোর ${toBanglaDigits(String(avgScore))}`}>
              <circle cx="55" cy="55" r="46" fill="none" stroke="var(--card-2)" strokeWidth="10" />
              <circle
                cx="55" cy="55" r="46" fill="none" stroke="var(--accent)" strokeWidth="10" strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 46} strokeDashoffset={2 * Math.PI * 46 * (1 - avgScore / 100)}
                transform="rotate(-90 55 55)"
              />
            </svg>
            <div className="score-text">
              <span className="score-num">{toBanglaDigits(String(avgScore))}</span>
              <span className="score-label">/১০০</span>
            </div>
          </div>
          <div>
            <div className="score-head">{scoreLabel(avgScore)}</div>
            <p className="muted" style={{ margin: '4px 0 0' }}>
              জামাত ২০ · একা ১৫ · কাজা ৮ — জামাতে পড়লে স্কোর সবচেয়ে বেশি বাড়ে।
            </p>
            <div className="streak-line">
              <Icon name="flame" size={18} />
              <span>
                স্ট্রিক <strong>{toBanglaDigits(String(streakInfo.current))} দিন</strong> · সেরা{' '}
                <strong>{toBanglaDigits(String(streakInfo.best))} দিন</strong>
              </span>
            </div>
          </div>
        </div>
        <div className="badge-row">
          {BADGES.map((b) => (
            <span key={b.days} className={`badge ${streakInfo.best >= b.days ? 'earned' : ''}`}>
              <Icon name={streakInfo.best >= b.days ? 'award' : 'lock'} size={15} /> {b.label}
            </span>
          ))}
        </div>
        <p className="gentle">
          একদিন মিস মানেই শেষ নয় — স্ট্রিক ভাঙলেও আপনার আগের আমলগুলো থেকে যায়। পরের নামাজ থেকে আবার শুরু করুন
        </p>
      </section>

      <section className="card stat-grid">
        <div className="stat"><div className="stat-num">{toBanglaDigits(String(pct))}%</div><div className="stat-label">নামাজ আদায়</div></div>
        <div className="stat"><div className="stat-num">{toBanglaDigits(String(prayed))}/{toBanglaDigits(String(totalSlots))}</div><div className="stat-label">ওয়াক্ত পড়া হয়েছে</div></div>
        <div className="stat"><div className="stat-num">{toBanglaDigits(String(jamaatPct))}%</div><div className="stat-label">জামাতে পড়া</div></div>
        <div className="stat"><div className="stat-num">{toBanglaDigits(String(qaza))}টি</div><div className="stat-label">কাজা</div></div>
        <div className="stat"><div className="stat-num">{toBanglaDigits(String(tahajjudDays))} দিন</div><div className="stat-label">তাহাজ্জুদ</div></div>
        <div className="stat"><div className="stat-num">{toBanglaDigits(String(thisMonth))}% / {toBanglaDigits(String(lastMonth))}%</div><div className="stat-label">এই মাস / গত মাস</div></div>
      </section>

      <section className="card">
        <h2>৩০ দিনের হিটম্যাপ</h2>
        <div className="heatmap">
          {Array.from({ length: 30 }, (_, i) => {
            const d = new Date()
            d.setDate(d.getDate() - (29 - i))
            const log = all[dateKey(d)]
            const score = dayScore(log)
            const cls = score === 0 ? '' : score < 40 ? 'heat-1' : score < 70 ? 'heat-2' : score < 95 ? 'heat-3' : 'heat-4'
            return <div key={dateKey(d)} className={`heat-cell ${cls}`} title={`${dateKey(d)}: স্কোর ${toBanglaDigits(String(score))}`} />
          })}
        </div>
        <p className="muted">গাঢ় সবুজ = ভালো দিন। ফাঁকা ঘর মানে সেদিন লগ হয়নি।</p>
      </section>

      <section className="card">
        <h2>কোন ওয়াক্তে কেমন — রাডার</h2>
        <div className="radar-wrap">
          <svg width="220" height="210" viewBox="0 0 220 210" role="img" aria-label="পাঁচ ওয়াক্তের রাডার চার্ট">
            <polygon points={radarOuter} fill="none" stroke="var(--border)" strokeWidth="1.5" />
            <polygon points={radarInner} fill="var(--accent)" fillOpacity={0.16} stroke="var(--accent)" strokeWidth="2" />
            {radar.map((r) => (
              <text key={r.bn} x={110 + 90 * Math.cos(r.angle)} y={105 + 90 * Math.sin(r.angle)} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--text)">
                {r.bn}
              </text>
            ))}
          </svg>
        </div>
        <p className="muted" style={{ textAlign: 'center' }}>যে ওয়াক্তের কোণা ভেতরে ঢুকে আছে, সেটাই আপনার দুর্বল ওয়াক্ত — সেটায় একটু বেশি খেয়াল দিন।</p>
      </section>

      <section className="card">
        <h2>দিনভিত্তিক চার্ট</h2>
        <div className="chart">
          {days.map((d) => {
            const n = countPrayed(d.log)
            return (
              <div key={d.date} className="bar-col" title={`${d.date}: ${toBanglaDigits(String(n))}/৫ ওয়াক্ত পড়া হয়েছে`}>
                <div className="bar" style={{ height: `${(n / maxBar) * 100}%` }} />
                {/* Day labels only on the 7-day view: 30 labels in ~300px
                    overflow and overlap at phone width. */}
                {range === 7 && <div className="bar-label">{toBanglaDigits(d.date.slice(8))}</div>}
              </div>
            )
          })}
        </div>
        <p className="muted">প্রতিটি বার = একদিনে কয় ওয়াক্ত পড়া হয়েছে (৫-এর মধ্যে)।</p>
      </section>

      <section className="card">
        <h2>ওয়াক্তভিত্তিক হিসাব</h2>
        {PRAYERS.map((p) => {
          const n = days.filter((d) => {
            const s = d.log?.prayers[p.key]
            return s === 'jamaat' || s === 'eka'
          }).length
          const j = days.filter((d) => d.log?.prayers[p.key] === 'jamaat').length
          return (
            <div key={p.key} className="per-prayer">
              <div className="per-name">{p.bn}</div>
              <div className="per-bar"><div style={{ width: `${(n / range) * 100}%` }} /></div>
              <div className="per-num">{toBanglaDigits(String(n))}/{toBanglaDigits(String(range))} · জামাত {toBanglaDigits(String(j))}</div>
            </div>
          )
        })}
      </section>
    </div>
  )
}
