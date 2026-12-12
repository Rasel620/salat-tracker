import { useMemo, useState } from 'react'
import type { PrayerKey, PrayerStatus, PrayerTimes } from '../lib/types'
import { PRAYERS, STATUS_LINES } from '../lib/types'
import { formatTime12 } from '../lib/storage'
import { toMinutes, waqtEnd } from '../lib/prayerApi'
import { tapHaptic } from '../lib/haptics'
import Icon from './Icon'

interface Props {
  times: PrayerTimes | null
  /** Active mosque profile's jamaat times, Maghrib already resolved (auto = waqt + 5 min). */
  jamaat: Record<PrayerKey, string>
  status: Record<PrayerKey, PrayerStatus>
  onChange: (key: PrayerKey, status: PrayerStatus) => void
  /** Fresh fetch failed with no times at all — show retry, not dashes. */
  loadFailed?: boolean
  onRetry?: () => void
  /** Viewing today (current-waqt highlight + missed hints) vs another date. */
  isToday: boolean
  /** Viewing a past date — an off waqt reads "পড়া হয়নি". */
  isPast: boolean
}

/**
 * The five waqt rows, each with a big toggle switch (Rasel, 2026-12-12).
 * Off + tap → two options appear under the row: জামাতে / একা; picking
 * one turns the toggle on with that status. On + tap → off. A waqt left
 * off counts as owed in the Qaza tracker once the day is finished
 * (the Qaza page's suggestion reads unmarked past prayers).
 */
export default function PrayerCard({ times, jamaat, status, onChange, loadFailed, onRetry, isToday, isPast }: Props) {
  const [optionsFor, setOptionsFor] = useState<PrayerKey | null>(null)

  const nowMins = new Date().getHours() * 60 + new Date().getMinutes()
  // Current waqt: the last one whose waqt has started and next hasn't.
  const currentKey: PrayerKey | null = useMemo(() => {
    if (!times) return null
    let cur: PrayerKey = 'isha'
    for (const p of PRAYERS) {
      if (toMinutes(times[p.key]) <= nowMins) cur = p.key
    }
    return cur
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [times, Math.floor(nowMins / 5)])

  const tapToggle = (key: PrayerKey, prayed: boolean) => {
    tapHaptic()
    if (prayed) {
      onChange(key, '')
      setOptionsFor(null)
    } else {
      setOptionsFor(optionsFor === key ? null : key)
    }
  }

  const pick = (key: PrayerKey, s: PrayerStatus) => {
    tapHaptic()
    onChange(key, s)
    setOptionsFor(null)
  }

  // No times yet (first launch, no cache): a real loading card on a
  // visible surface — never five rows of bare dashes on a dark
  // background, which on a slow connection reads as a black screen.
  if (!times) {
    return (
      <section className="prayer-day" aria-label="আজকের নামাজ">
        <div className="card times-loading-card">
          {!loadFailed && <span className="spinner spinner-lg" aria-hidden="true" />}
          {loadFailed ? (
            <>
              <p className="times-loading-title">সময় আনা যায়নি</p>
              <p className="muted">ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।</p>
              <button type="button" className="btn-ghost times-retry" onClick={onRetry}>
                আবার চেষ্টা করুন
              </button>
            </>
          ) : (
            <>
              <p className="times-loading-title">নামাজের সময় আনছি…</p>
              <p className="muted">একটু অপেক্ষা করুন — সময় চলে আসবে।</p>
            </>
          )}
        </div>
      </section>
    )
  }

  return (
    <section className="prayer-day" aria-label="আজকের নামাজ">
      <div className="prayer-list">
        {PRAYERS.map((p) => {
          const cur = status[p.key]
          const waqtStarted = toMinutes(times[p.key]) <= nowMins
          // Fajr is the exception: its waqt ENDS at sunrise, long before
          // Dhuhr starts. Without this, the Fajr row kept showing
          // "এখন পড়ার সময়" all morning (currentKey stays 'fajr' until
          // Dhuhr) while the hero correctly said Fajr's waqt was over.
          const fajrEnded = p.key === 'fajr' && nowMins >= toMinutes(times.sunrise)
          const isCurrent = isToday && p.key === currentKey && !fajrEnded
          const prayed = cur === 'jamaat' || cur === 'eka' || cur === 'qaza'
          const missed = isToday && waqtStarted && !prayed && !isCurrent
          const end = waqtEnd(p.key, times, times.fajr)
          const detail = prayed
            ? STATUS_LINES[cur].replace(/^[✓✗] /, '')
            : isCurrent
              ? 'এখন পড়ার সময়'
              : missed
                ? 'ওয়াক্ত শেষ — কাজা পড়ে নিন'
                : isPast
                  ? 'পড়া হয়নি'
                  : `শেষ ${formatTime12(end)}${p.key === 'isha' ? ' (ভোর)' : ''}`
          return (
            <div key={p.key} className="prayer-block">
              <div
                className={`prayer-row ${isCurrent ? 'now' : ''} ${prayed ? 'done' : ''}`}
              >
                <span className="prayer-main">
                  <span className="prayer-name">{p.bn}</span>
                  <span className={`prayer-sub ${missed || (isPast && !prayed) ? 'sub-hoyni' : cur === 'qaza' ? 'sub-qaza' : ''}`}>{detail}</span>
                </span>
                <span className="prayer-times">
                  <span className="prayer-waqt">{formatTime12(times[p.key])}</span>
                  <span className="prayer-jamaat">জামাত {formatTime12(jamaat[p.key])}</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prayed}
                  aria-label={`${p.bn} নামাজ ${prayed ? 'পড়া হয়েছে, বন্ধ করতে ট্যাপ করুন' : 'পড়া হয়নি, জামাতে বা একা বাছতে ট্যাপ করুন'}`}
                  className={`waqt-switch ${prayed ? 'on' : ''}`}
                  onClick={() => tapToggle(p.key, prayed)}
                >
                  <span className="waqt-switch-knob" aria-hidden="true" />
                </button>
              </div>
              {optionsFor === p.key && !prayed && (
                <div className="waqt-options" role="group" aria-label={`${p.bn} কীভাবে পড়লেন`}>
                  <button type="button" className="waqt-option" onClick={() => pick(p.key, 'jamaat')}>
                    <Icon name="mosque" size={20} /> জামাতে
                  </button>
                  <button type="button" className="waqt-option" onClick={() => pick(p.key, 'eka')}>
                    <Icon name="home" size={20} /> একা
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
