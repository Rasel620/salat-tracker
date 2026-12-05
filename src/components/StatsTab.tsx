import { useMemo, useState } from 'react'
import type { DayLog, PrayerKey } from '../lib/types'
import { PRAYERS } from '../lib/types'
import { dateKey, getAllDays, toBanglaDigits } from '../lib/storage'

function countPrayed(log: DayLog | undefined): number {
  if (!log) return 0
  return (Object.values(log.prayers) as string[]).filter((s) => s === 'jamaat' || s === 'eka').length
}

export default function StatsTab() {
  const [range, setRange] = useState<7 | 30>(7)
  const days = useMemo(() => {
    const all = getAllDays()
    const list: { date: string; log?: DayLog }[] = []
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = dateKey(d)
      list.push({ date: key, log: all[key] })
    }
    return list
  }, [range])

  const totalSlots = range * 5
  const prayed = days.reduce((s, d) => s + countPrayed(d.log), 0)
  const jamaat = days.reduce(
    (s, d) => s + (Object.values(d.log?.prayers ?? {}) as string[]).filter((v) => v === 'jamaat').length,
    0,
  )
  const tahajjudDays = days.filter((d) => d.log?.tahajjud).length
  const pct = totalSlots ? Math.round((prayed / totalSlots) * 100) : 0
  const jamaatPct = prayed ? Math.round((jamaat / prayed) * 100) : 0

  // Current streak: consecutive days (ending today/yesterday) with 5/5.
  let streak = 0
  for (let i = 0; i < 60; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const log = getAllDays()[dateKey(d)]
    if (i === 0 && !log) continue // today may not be finished yet
    if (countPrayed(log) >= 5) streak++
    else if (i > 0) break
  }

  const maxBar = 5

  return (
    <div>
      <div className="range-switch">
        <button type="button" className={range === 7 ? 'active' : ''} onClick={() => setRange(7)}>গত ৭ দিন</button>
        <button type="button" className={range === 30 ? 'active' : ''} onClick={() => setRange(30)}>গত ৩০ দিন</button>
      </div>

      <section className="card stat-grid">
        <div className="stat"><div className="stat-num">{toBanglaDigits(String(pct))}%</div><div className="stat-label">নামাজ আদায়</div></div>
        <div className="stat"><div className="stat-num">{toBanglaDigits(String(prayed))}/{toBanglaDigits(String(totalSlots))}</div><div className="stat-label">ওয়াক্ত পড়া হয়েছে</div></div>
        <div className="stat"><div className="stat-num">{toBanglaDigits(String(jamaatPct))}%</div><div className="stat-label">জামাতে পড়া</div></div>
        <div className="stat"><div className="stat-num">{toBanglaDigits(String(streak))} দিন</div><div className="stat-label">৫ ওয়াক্তের স্ট্রিক</div></div>
        <div className="stat"><div className="stat-num">{toBanglaDigits(String(tahajjudDays))} দিন</div><div className="stat-label">তাহাজ্জুদ</div></div>
      </section>

      <section className="card">
        <h2>দিনভিত্তিক চার্ট</h2>
        <div className="chart">
          {days.map((d) => {
            const n = countPrayed(d.log)
            return (
              <div key={d.date} className="bar-col" title={`${d.date}: ${n}/৫`}>
                <div className="bar" style={{ height: `${(n / maxBar) * 100}%` }} />
                <div className="bar-label">{toBanglaDigits(d.date.slice(8))}</div>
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
