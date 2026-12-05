import { useEffect, useState } from 'react'
import type { PrayerKey, PrayerTimes } from '../lib/types'
import { PRAYERS } from '../lib/types'
import { banglaDate, toBanglaDigits } from '../lib/storage'
import { formatCountdown, toMinutes } from '../lib/prayerApi'

interface Props {
  times: PrayerTimes | null
  locationLabel: string
  doneCount: number
  onPickLocation: () => void
}

export default function Hero({ times, locationLabel, doneCount, onPickLocation }: Props) {
  const [, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  let nextKey: PrayerKey | null = null
  let nextLabel = ''
  let nextTime = ''
  let countdown = ''
  if (times) {
    const now = new Date()
    const mins = now.getHours() * 60 + now.getMinutes()
    for (const p of PRAYERS) {
      const t = times[p.key]
      if (t && toMinutes(t) > mins) {
        nextKey = p.key
        nextLabel = p.bn
        nextTime = t
        const target = new Date(now)
        const [h, m] = t.split(':').map(Number)
        target.setHours(h, m, 0, 0)
        countdown = formatCountdown(target.getTime() - now.getTime())
        break
      }
    }
    if (!nextKey) {
      nextLabel = 'ফজর'
      nextTime = times.fajr
      const target = new Date(now)
      target.setDate(target.getDate() + 1)
      const [h, m] = times.fajr.split(':').map(Number)
      target.setHours(h, m, 0, 0)
      countdown = formatCountdown(target.getTime() - now.getTime())
    }
  }

  const pct = Math.round((doneCount / 5) * 100)
  const R = 26
  const C = 2 * Math.PI * R

  return (
    <header className="hero">
      <div className="hero-top">
        <div>
          <div className="hero-date">{banglaDate()}</div>
          {times?.hijri && <div className="hero-hijri">{times.hijri}</div>}
          <button className="loc-btn" onClick={onPickLocation} type="button">
            📍 {locationLabel} · বদলান
          </button>
        </div>
        <div className="ring-wrap" title={`আজ ${doneCount}/৫ ওয়াক্ত`}>
          <svg width="68" height="68" viewBox="0 0 68 68">
            <circle cx="34" cy="34" r={R} fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="6" />
            <circle
              cx="34" cy="34" r={R} fill="none" stroke="#fbbf24" strokeWidth="6"
              strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C - (C * pct) / 100}
              transform="rotate(-90 34 34)"
            />
          </svg>
          <div className="ring-text">{toBanglaDigits(String(doneCount))}/৫</div>
        </div>
      </div>
      {times ? (
        <div className="next">
          <div className="next-label">পরবর্তী ওয়াক্ত</div>
          <div className="next-name">{nextLabel}</div>
          <div className="next-time">{toBanglaDigits(nextTime)}</div>
          <div className="countdown">⏳ {toBanglaDigits(countdown)} বাকি</div>
        </div>
      ) : (
        <div className="next"><div className="next-label">নামাজের সময় আনছি…</div></div>
      )}
    </header>
  )
}
