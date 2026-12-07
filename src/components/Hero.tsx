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
  /** Optional: open the Friday page when the Friday banner is tapped. */
  onOpenFriday?: () => void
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

/** "HH:MM:SS" countdown → Bangla words, e.g. "০২:১৫:৩০" → "২ ঘণ্টা ১৫ মিনিট",
 *  "00:42:10" → "৪২ মিনিট", under a minute → "৩০ সেকেন্ড". */
function countdownWords(countdown: string): string {
  const parts = countdown.split(':').map((p) => Number(p) || 0)
  const h = parts[0] ?? 0
  const m = parts[1] ?? 0
  const s = parts[2] ?? 0
  if (h > 0) return `${toBanglaDigits(String(h))} ঘণ্টা ${toBanglaDigits(String(m))} মিনিট`
  if (m > 0) return `${toBanglaDigits(String(m))} মিনিট`
  return `${toBanglaDigits(String(s))} সেকেন্ড`
}

/** Short Bangla date for the top-bar pill: weekday + day + month. */
function shortBanglaDate(d: Date = new Date()): string {
  try {
    return d.toLocaleDateString('bn-BD', { weekday: 'long', day: 'numeric', month: 'long' })
  } catch {
    return banglaDate(d)
  }
}

/** Faint mosque silhouette used as the hero card's watermark. */
function MosqueWatermark() {
  return (
    <svg className="hero-mosque" viewBox="0 0 220 120" aria-hidden="true" focusable="false">
      <path
        d="M110 18 L110 10 L106 14 L106 22
           C 88 30 76 44 74 62 L 74 120 L 146 120 L 146 62
           C 144 44 132 30 110 22 Z
           M 46 62 L 46 120 L 62 120 L 62 62
           M 54 34 L 54 62
           M 50 34 L 58 34 L 58 28 L 54 22 L 50 28 Z
           M 158 62 L 158 120 L 174 120 L 174 62
           M 166 34 L 166 62
           M 162 34 L 170 34 L 170 28 L 166 22 L 162 28 Z
           M 96 120 L 96 96 A 14 14 0 0 1 124 96 L 124 120 Z"
        fill="currentColor"
      />
    </svg>
  )
}

export default function Hero({ times, jamaat, locationLabel, doneCount, onPickLocation, theme, onToggleTheme, onOpenMenu, onOpenFriday }: Props) {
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
  const isFriday = now.getDay() === 5
  const nextWaqt: NextInfo | null = times
    ? nextIn({ fajr: times.fajr, dhuhr: times.dhuhr, asr: times.asr, maghrib: times.maghrib, isha: times.isha }, now, 'fajr')
    : null
  const nextJamaat: NextInfo | null = jamaat ? nextIn(jamaat, now, 'fajr') : null
  const current: CurrentInfo | null = times ? currentWaqt(times, now) : null

  return (
    <header className="hero">
      <div className="hero-top">
        <div className="hero-pills">
          <span className="date-pill">
            <Icon name="calendar" size={15} /> {shortBanglaDate(now)}
          </span>
          <button className="loc-pill" onClick={onPickLocation} type="button">
            <Icon name="location-pin" size={15} /> {locationLabel} · বদলান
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

      <div className="date-card">
        <span className="date-card-icon"><Icon name="moon" size={26} /></span>
        <span className="date-card-text">
          {times?.hijri && <span className="date-card-hijri">{times.hijri}</span>}
          <span className="date-card-bangla">{banglaDate(now)}</span>
        </span>
      </div>

      {nextWaqt ? (
        <section className="hero-card" aria-label={`পরবর্তী নামাজ ${nextWaqt.label}, ${countdownWords(nextWaqt.countdown)} বাকি`}>
          <MosqueWatermark />
          <div className="hero-main">
            <div className="hero-next">
              <div className="hero-next-label">পরবর্তী নামাজ</div>
              <div className="hero-next-name">{nextWaqt.label}</div>
              <div className="hero-next-time">{formatTime12(nextWaqt.time)}</div>
              {nextJamaat && (
                <div className="hero-jamaat">জামাত {formatTime12(nextJamaat.time)}</div>
              )}
            </div>
            <div className="hero-divider" aria-hidden="true" />
            <div className="hero-tahajjud">
              <div className="hero-tahajjud-label">তাহাজ্জুদ শেষ</div>
              <div className="hero-tahajjud-time">{times ? formatTime12(times.fajr) : '…'}</div>
              <div className="hero-tahajjud-note">ফজরের ওয়াক্ত শুরু</div>
            </div>
          </div>

          <div className="hero-sun-row">
            <span className="hero-sun-item">
              <Icon name="sunrise" size={16} /> সূর্যোদয় {times ? formatTime12(times.sunrise) : '…'}
            </span>
            <span className="hero-sun-item">
              <Icon name="sunset" size={16} /> সূর্যাস্ত {times ? formatTime12(times.maghrib) : '…'}
            </span>
          </div>

          <div className="hero-progress-bar" role="progressbar" aria-valuenow={Math.round(nextWaqt.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${nextWaqt.label} পর্যন্ত সময়ের অগ্রগতি`}>
            <div className="hero-progress-fill" style={{ width: `${Math.round(nextWaqt.progress * 100)}%` }} />
          </div>

          <div className="hero-foot">
            <span className="hero-live"><span className="hero-live-dot" /> চলমান</span>
            <span className="hero-countdown">{countdownWords(nextWaqt.countdown)} বাকি</span>
          </div>
        </section>
      ) : (
        <section className="hero-card">
          <div className="hero-next-name">নামাজের সময় আনছি…</div>
        </section>
      )}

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

      {isFriday && (
        onOpenFriday ? (
          <button type="button" className="friday-banner" onClick={onOpenFriday}>
            <Icon name="book-open" size={20} />
            <span className="friday-banner-text">
              <strong>আজ শুক্রবার</strong> — সূরা কাহফ পড়ুন
            </span>
            <Icon name="arrow-right" size={16} />
          </button>
        ) : (
          <div className="friday-banner" role="note">
            <Icon name="book-open" size={20} />
            <span className="friday-banner-text">
              <strong>আজ শুক্রবার</strong> — সূরা কাহফ পড়ুন
            </span>
          </div>
        )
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
