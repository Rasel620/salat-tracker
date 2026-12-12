import { useEffect, useState } from 'react'
import type { PrayerKey, PrayerStatus, PrayerTimes } from '../lib/types'
import { PRAYERS } from '../lib/types'
import { banglaDate, formatTime12, toBanglaDigits } from '../lib/storage'
import { formatCountdown, toMinutes } from '../lib/prayerApi'
import type { Theme } from '../lib/storage'
import Icon from './Icon'

interface Props {
  times: PrayerTimes | null
  locationLabel: string
  doneCount: number
  onPickLocation: () => void
  theme: Theme
  onToggleTheme: () => void
  onOpenMenu: () => void
  /** Fresh fetch in flight over already-visible (cached) times. */
  refreshing?: boolean
  /** Fresh fetch failed while cached times are on screen — gentle retry. */
  refreshFailed?: boolean
  /** Fresh fetch failed with no times at all — loading card + retry. */
  loadFailed?: boolean
  onRetry?: () => void
  /** Date being viewed on the Namaz tab, YYYY-MM-DD (Rasel, 2026-12-12). */
  viewDate: string
  isToday: boolean
  /** That date's prayer statuses — arc dots turn gold where prayed. */
  viewStatus: Record<PrayerKey, PrayerStatus>
  onPickDate: () => void
  onBackToToday: () => void
}

/** Approximate Dhaka times (Karachi + Hanafi) — only for placing the
 *  skeleton dots on the arc before the first fetch resolves. */
const SKELETON_TIMES: Record<PrayerKey, string> = {
  fajr: '05:06',
  dhuhr: '11:49',
  asr: '15:36',
  maghrib: '17:11',
  isha: '18:31',
}

interface NextInfo {
  key: PrayerKey
  label: string
  time: string
  countdown: string
}

function nextIn(
  schedule: Record<PrayerKey, string>,
  now: Date,
): NextInfo {
  const mins = now.getHours() * 60 + now.getMinutes()
  const entries = PRAYERS.map((p) => ({ key: p.key, bn: p.bn, mins: toMinutes(schedule[p.key]) }))
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]
    if (e.mins > mins) {
      const target = new Date(now)
      target.setHours(Math.floor(e.mins / 60), e.mins % 60, 0, 0)
      return { key: e.key, label: e.bn, time: schedule[e.key], countdown: formatCountdown(target.getTime() - now.getTime()) }
    }
  }
  const first = entries[0]
  const target = new Date(now)
  target.setDate(target.getDate() + 1)
  target.setHours(Math.floor(first.mins / 60), first.mins % 60, 0, 0)
  return { key: first.key, label: first.bn, time: schedule[first.key], countdown: formatCountdown(target.getTime() - now.getTime()) }
}

/** "HH:MM:SS" countdown → Bangla words, e.g. "০২:১৫:৩০" → "২ ঘণ্টা ১৫ মিনিট",
 *  "00:42:10" → "৪২ মিনিট", under a minute → "৩০ সেকেন্ড". */
function countdownWords(countdown: string): string {
  const parts = countdown.split(':').map((p) => Number(p) || 0)
  const h = parts[0] ?? 0
  const m = parts[1] ?? 0
  const s = parts[2] ?? 0
  if (h > 0) return m > 0 ? `${toBanglaDigits(String(h))} ঘণ্টা ${toBanglaDigits(String(m))} মিনিট` : `${toBanglaDigits(String(h))} ঘণ্টা`
  if (m > 0) return `${toBanglaDigits(String(m))} মিনিট`
  return `${toBanglaDigits(String(s))} সেকেন্ড`
}

/** Possessive form for the pill: "মাগরিবের আর …", "ফজরের আর …", "ইশার আর …". */
function genitive(label: string): string {
  return label === 'ইশা' ? 'ইশার' : `${label}ের`
}

function englishDate(d: Date): string {
  try {
    return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  } catch {
    return ''
  }
}

/** The sky arc: a thin quadratic curve the sun (or moon) travels.
 *  P0 (16,104) → control (180,-28) → P2 (344,104), viewBox 0 0 360 116. */
const ARC = { x0: 16, y0: 104, cx: 180, cy: -28, x1: 344, y1: 104 }

function arcPoint(t: number): { x: number; y: number } {
  const u = 1 - t
  return {
    x: u * u * ARC.x0 + 2 * u * t * ARC.cx + t * t * ARC.x1,
    y: u * u * ARC.y0 + 2 * u * t * ARC.cy + t * t * ARC.y1,
  }
}

/** Points for a small five-point star centred at (cx, cy). */
function starPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2
    const rad = i % 2 === 0 ? r : r * 0.45
    pts.push(`${(cx + rad * Math.cos(angle)).toFixed(1)},${(cy + rad * Math.sin(angle)).toFixed(1)}`)
  }
  return pts.join(' ')
}

export default function Hero({ times, locationLabel, doneCount, onPickLocation, theme, onToggleTheme, onOpenMenu, refreshing, refreshFailed, loadFailed, onRetry, viewDate, isToday, viewStatus, onPickDate, onBackToToday }: Props) {
  // The pill speaks in whole minutes ("২ ঘণ্টা ২৬ মিনিট"), never ticking
  // seconds — a 15-second refresh is plenty and keeps waqt boundaries
  // (and the day/night flip) within a few seconds of on-time.
  const [, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(id)
  }, [])

  const now = new Date()
  const [vy, vm, vd] = viewDate.split('-').map(Number)
  const viewDateObj = new Date(vy, vm - 1, vd)
  const nowMins = now.getHours() * 60 + now.getMinutes()
  const fajrMins = times ? toMinutes(times.fajr) : 5 * 60 + 6
  const ishaMins = times ? toMinutes(times.isha) : 18 * 60 + 31
  const maghribMins = times ? toMinutes(times.maghrib) : 17 * 60 + 11
  const sunriseMins = times ? toMinutes(times.sunrise) : 6 * 60 + 28
  // Night is Maghrib → sunrise, so Fajr at 4:40am is night, never a
  // white flash. (App.tsx uses the same rule for the theme.)
  const isNight = times
    ? nowMins >= maghribMins || nowMins < sunriseMins
    : now.getHours() >= 18 || now.getHours() < 6

  const nextWaqt: NextInfo | null = times
    ? nextIn({ fajr: times.fajr, dhuhr: times.dhuhr, asr: times.asr, maghrib: times.maghrib, isha: times.isha }, now)
    : null

  // Arc positions: the day runs Fajr → Isha; the night runs Maghrib → Fajr.
  const daySpan = Math.max(60, ishaMins - fajrMins)
  const dayT = (mins: number) => Math.min(1, Math.max(0, (mins - fajrMins) / daySpan))
  const nightLen = Math.max(60, fajrMins + 24 * 60 - maghribMins)
  const nightPassed = nowMins >= maghribMins ? nowMins - maghribMins : nowMins + 24 * 60 - maghribMins
  const travellerT = isNight ? Math.min(1, Math.max(0, nightPassed / nightLen)) : dayT(nowMins)
  const traveller = arcPoint(travellerT)
  const allDone = doneCount >= 5

  return (
    <header className="hero">
      <div className="hero-top">
        <button className="loc-pill" onClick={onPickLocation} type="button">
          <Icon name="location-pin" size={15} /> {locationLabel} · বদলান
        </button>
        <div className="hero-actions">
          <button className="theme-btn" onClick={onToggleTheme} type="button" aria-label="ডার্ক মোড বদলান" title="ডার্ক / লাইট মোড">
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={20} />
          </button>
          <button className="theme-btn" onClick={onOpenMenu} type="button" aria-label="মেনু খুলুন" title="মেনু">
            <Icon name="menu" size={20} />
          </button>
        </div>
      </div>

      <section
        className="sky-hero"
        aria-label={!isToday ? `${banglaDate(viewDateObj)}-এর নামাজ` : nextWaqt ? `পরবর্তী নামাজ ${nextWaqt.label}, ${genitive(nextWaqt.label)} আর ${countdownWords(nextWaqt.countdown)}` : 'নামাজের সময় আনছি'}
      >
        <svg className="sky-arc" viewBox="0 0 360 116" aria-hidden="true" focusable="false">
          <path d="M16 104 Q180 -28 344 104" className="sky-arc-path" fill="none" />
          {times &&
            PRAYERS.map((p) => {
              const t = dayT(toMinutes(times[p.key]))
              const pt = arcPoint(t)
              // Today: gold once the waqt has passed. Another date: gold
              // where that day's prayer is logged as prayed.
              const passed = isToday
                ? toMinutes(times[p.key]) <= nowMins
                : viewStatus[p.key] === 'jamaat' || viewStatus[p.key] === 'eka' || viewStatus[p.key] === 'qaza'
              const isNext = isToday && nextWaqt?.key === p.key
              if (allDone) {
                return <polygon key={p.key} points={starPoints(pt.x, pt.y, 7)} className="sky-star" />
              }
              return (
                <circle
                  key={p.key}
                  cx={pt.x}
                  cy={pt.y}
                  r={isNext ? 6.5 : 5}
                  className={`sky-dot ${passed ? 'passed' : ''} ${isNext ? 'next' : ''}`}
                />
              )
            })}
          {!times &&
            PRAYERS.map((p) => {
              // First load, no cache yet: five softly pulsing skeleton
              // dots on the arc, so the hero is visibly alive while the
              // times load — never a bare dark surface.
              const pt = arcPoint(dayT(toMinutes(SKELETON_TIMES[p.key])))
              return <circle key={p.key} cx={pt.x} cy={pt.y} r={5} className="sky-dot skeleton" />
            })}
          {isNight ? (
            <g>
              <mask id="sky-moon-mask">
                <rect x="0" y="0" width="360" height="116" fill="white" />
                <circle cx={traveller.x + 5} cy={traveller.y - 3} r={9} fill="black" />
              </mask>
              <circle cx={traveller.x} cy={traveller.y} r={10} className="sky-moon" mask="url(#sky-moon-mask)" />
            </g>
          ) : (
            <g>
              <circle cx={traveller.x} cy={traveller.y} r={17} className="sky-sun-halo" />
              <circle cx={traveller.x} cy={traveller.y} r={11} className="sky-sun" />
            </g>
          )}
        </svg>
        {!isToday ? (
          <div className="sky-next">
            <div className="sky-next-label">যে তারিখ দেখছেন</div>
            <div className="sky-next-name">{banglaDate(viewDateObj)}</div>
            <button type="button" className="sky-pill sky-pill-btn" onClick={onBackToToday}>
              আজকের দিনে ফিরুন
            </button>
          </div>
        ) : nextWaqt ? (
          <div className="sky-next">
            <div className="sky-next-label">পরবর্তী নামাজ</div>
            <div className="sky-next-name">{nextWaqt.label}</div>
            <div className="sky-next-time">{formatTime12(nextWaqt.time)}</div>
            <div className="sky-pill">
              {genitive(nextWaqt.label)} আর {countdownWords(nextWaqt.countdown)}
            </div>
            {refreshing ? (
              <div className="sky-updating">
                <span className="spinner" aria-hidden="true" /> সময় আপডেট হচ্ছে…
              </div>
            ) : refreshFailed ? (
              <button type="button" className="sky-updating sky-updating-btn" onClick={onRetry}>
                সময় আপডেট হয়নি — আবার চেষ্টা করুন
              </button>
            ) : null}
          </div>
        ) : loadFailed ? (
          <div className="sky-next">
            <div className="sky-next-name">সময় আনা যায়নি</div>
            <button type="button" className="sky-retry" onClick={onRetry}>
              আবার চেষ্টা করুন
            </button>
          </div>
        ) : (
          <div className="sky-next">
            <div className="sky-loading">
              <span className="spinner spinner-lg" aria-hidden="true" />
              <span className="sky-next-name">নামাজের সময় আনছি…</span>
            </div>
          </div>
        )}
      </section>

      <button type="button" className="date-line" onClick={onPickDate} aria-label="তারিখ বদলান">
        <span className="date-line-bn">
          <Icon name="calendar" size={16} /> {banglaDate(viewDateObj)}
        </span>
        {times?.hijri ? <span className="date-line-hijri">{times.hijri}</span> : null}
        <span className="date-line-en">{englishDate(viewDateObj)}</span>
        <span className="method-chip">{locationLabel}</span>
      </button>
    </header>
  )
}
