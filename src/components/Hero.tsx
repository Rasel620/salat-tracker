import { useEffect, useState } from 'react'
import type { PrayerKey, PrayerTimes } from '../lib/types'
import { PRAYERS } from '../lib/types'
import { banglaDate, formatTime12, toBanglaDigits } from '../lib/storage'
import { formatCountdown, toMinutes, waqtEnd } from '../lib/prayerApi'
import type { Theme } from '../lib/storage'
import Icon from './Icon'

interface Props {
  times: PrayerTimes | null
  jamaat: Record<PrayerKey, string> | null
  locationLabel: string
  doneCount: number
  onPickLocation: () => void
  theme: Theme
  onToggleTheme: () => void
  onOpenMenu: () => void
}

interface NextInfo {
  key: PrayerKey
  label: string
  time: string
  countdown: string
  progress: number // 0..1 from previous waqt to this waqt
}

function nextIn(
  schedule: Record<PrayerKey, string>,
  now: Date,
  tomorrowFirstKey: PrayerKey,
): NextInfo {
  const mins = now.getHours() * 60 + now.getMinutes()
  const entries = PRAYERS.map((p) => ({ key: p.key, bn: p.bn, mins: toMinutes(schedule[p.key]) }))
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]
    if (e.mins > mins) {
      const prev = i === 0 ? entries[entries.length - 1].mins - 24 * 60 : entries[i - 1].mins
      const target = new Date(now)
      target.setHours(Math.floor(e.mins / 60), e.mins % 60, 0, 0)
      const progress = Math.min(1, Math.max(0, (mins - prev) / (e.mins - prev)))
      return { key: e.key, label: e.bn, time: schedule[e.key], countdown: formatCountdown(target.getTime() - now.getTime()), progress }
    }
  }
  const first = entries[0]
  const target = new Date(now)
  target.setDate(target.getDate() + 1)
  target.setHours(Math.floor(first.mins / 60), first.mins % 60, 0, 0)
  const prev = entries[entries.length - 1].mins
  const progress = Math.min(1, Math.max(0, (mins + 24 * 60 - prev) / (first.mins + 24 * 60 - prev)))
  return { key: first.key, label: first.bn, time: schedule[first.key], countdown: formatCountdown(target.getTime() - now.getTime()), progress }
}

interface CurrentInfo {
  key: PrayerKey
  label: string
  end: string
  /** null when this waqt's end has already passed (e.g. Fajr after sunrise). */
  countdown: string | null
}

/** The waqt running right now (the last one whose start has passed today),
 *  and when it ends. Before Fajr no waqt of today has started yet → null.
 *  Isha's end is tomorrow's Fajr: today's Fajr time is used as the proxy
 *  (tomorrow's differs by ~1 minute) and the target date rolls a day. */
function currentWaqt(times: PrayerTimes, now: Date): CurrentInfo | null {
  const mins = now.getHours() * 60 + now.getMinutes()
  const entries = PRAYERS.map((p) => ({ key: p.key, bn: p.bn, mins: toMinutes(times[p.key]) }))
  let idx = -1
  entries.forEach((e, i) => {
    if (e.mins <= mins) idx = i
  })
  if (idx < 0) {
    // Before today's Fajr, last night's Isha is still running — it ends
    // at today's Fajr. Returning null here made the hero claim no waqt
    // was running at all ("আজকের ফজরের ওয়াক্ত এখনো শুরু হয়নি").
    const fajr = entries[0]
    const target = new Date(now)
    target.setHours(Math.floor(fajr.mins / 60), fajr.mins % 60, 0, 0)
    const diff = target.getTime() - now.getTime()
    return {
      key: 'isha' as PrayerKey,
      label: 'ইশা',
      end: times.fajr,
      countdown: diff > 0 ? formatCountdown(diff) : null,
    }
  }
  const e = entries[idx]
  const end = waqtEnd(e.key, times, times.fajr)
  const endMins = toMinutes(end)
  const target = new Date(now)
  target.setHours(Math.floor(endMins / 60), endMins % 60, 0, 0)
  if (e.key === 'isha') target.setDate(target.getDate() + 1)
  const diff = target.getTime() - now.getTime()
  return { key: e.key, label: e.bn, end, countdown: diff > 0 ? formatCountdown(diff) : null }
}

export default function Hero({ times, jamaat, locationLabel, doneCount, onPickLocation, theme, onToggleTheme, onOpenMenu }: Props) {
  const [, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  // Scroll cue: visible while the hero fills the first screen, fades out
  // (opacity only — no bounce/loop, per the motion rules) once the user
  // has scrolled a little. The rAF throttle + flip-only setState keep it
  // from re-rendering on every scroll event.
  const [scrolledPast, setScrolledPast] = useState(false)
  useEffect(() => {
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      window.requestAnimationFrame(() => {
        ticking = false
        setScrolledPast((prev) => {
          const next = window.scrollY > 32
          return prev === next ? prev : next
        })
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const now = new Date()
  const nextWaqt: NextInfo | null = times
    ? nextIn({ fajr: times.fajr, dhuhr: times.dhuhr, asr: times.asr, maghrib: times.maghrib, isha: times.isha }, now, 'fajr')
    : null
  const nextJamaat: NextInfo | null = jamaat ? nextIn(jamaat, now, 'fajr') : null
  const current: CurrentInfo | null = times ? currentWaqt(times, now) : null

  const R = 62
  const C = 2 * Math.PI * R
  const pct = nextWaqt ? nextWaqt.progress : 0

  return (
    <header className="hero">
      <div className="hero-top">
        <div>
          <div className="hero-date">{banglaDate()}</div>
          {times?.hijri && <div className="hero-hijri">{times.hijri}</div>}
          <button className="loc-btn" onClick={onPickLocation} type="button">
            <Icon name="location-pin" size={16} /> {locationLabel} · বদলান
          </button>
        </div>
        <div className="hero-actions">
          <button className="theme-btn" onClick={onToggleTheme} type="button" aria-label="ডার্ক মোড বদলান" title="ডার্ক / লাইট মোড">
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={20} />
          </button>
          <button className="theme-btn" onClick={onOpenMenu} type="button" aria-label="মেনু খুলুন" title="মেনু">
            <Icon name="menu" size={20} />
          </button>
        </div>
      </div>

      {nextWaqt && nextJamaat ? (
        <>
          <div className="hero-ring">
            <div className="ring-wrap">
              <svg width="150" height="150" viewBox="0 0 150 150" role="img" aria-label={`পরবর্তী নামাজ ${nextWaqt.label}, ${nextWaqt.countdown} বাকি`}>
                <circle cx="75" cy="75" r={R} fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="8" />
                <circle
                  cx="75" cy="75" r={R} fill="none" stroke="var(--gold)" strokeWidth="8"
                  strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C - C * pct}
                  transform="rotate(-90 75 75)"
                />
              </svg>
              <div className="ring-text">
                <span className="ring-count">{toBanglaDigits(nextWaqt.countdown)}</span>
                <span className="ring-label">বাকি</span>
              </div>
            </div>
            <div className="next-name">
              {nextWaqt.label} <small>· পরবর্তী ওয়াক্ত</small>
            </div>
          </div>
          <div className="next-times">
            <div className="next-box">
              <div className="next-label">ওয়াক্ত শুরু</div>
              <div className="next-time">{formatTime12(nextWaqt.time)}</div>
              <div className="countdown"><Icon name="hourglass" size={14} /> {toBanglaDigits(nextWaqt.countdown)}</div>
            </div>
            <div className="next-box">
              <div className="next-label">জামাত · {nextJamaat.label}</div>
              <div className="next-time">{formatTime12(nextJamaat.time)}</div>
              <div className="countdown"><Icon name="hourglass" size={14} /> {toBanglaDigits(nextJamaat.countdown)}</div>
            </div>
          </div>
          {current ? (
            <div className="current-waqt">
              {current.countdown ? (
                <>
                  এখন {current.label} ওয়াক্ত চলছে · শেষ {formatTime12(current.end)} ·{' '}
                  <strong>শেষ হতে বাকি {toBanglaDigits(current.countdown)}</strong>
                </>
              ) : (
                <>
                  {current.label} ওয়াক্ত শেষ হয়ে গেছে · শেষ ছিল {formatTime12(current.end)}
                </>
              )}
            </div>
          ) : (
            <div className="current-waqt">আজকের ফজরের ওয়াক্ত এখনো শুরু হয়নি</div>
          )}
          <div className="hero-progress">
            আজ ৫ ওয়াক্তের মধ্যে {toBanglaDigits(String(doneCount))}টি পড়া হয়েছে {doneCount === 5 ? '· আলহামদুলিল্লাহ' : ''}
          </div>
        </>
      ) : (
        <div className="hero-ring">
          <div className="next-name">নামাজের সময় আনছি…</div>
        </div>
      )}
      <button
        type="button"
        className={`scroll-cue ${scrolledPast ? 'hidden' : ''}`}
        onClick={() => document.querySelector('.content')?.scrollIntoView({ behavior: 'smooth' })}
        aria-label="নিচে আরও আছে — স্ক্রল করুন"
        aria-hidden={scrolledPast}
        tabIndex={scrolledPast ? -1 : 0}
      >
        <span>আরও আছে</span>
        <Icon name="chevron-down" size={16} />
      </button>
    </header>
  )
}
