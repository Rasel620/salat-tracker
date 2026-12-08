import { useMemo, useRef, useState } from 'react'
import type { PrayerKey, PrayerStatus, PrayerTimes } from '../lib/types'
import { PRAYERS, STATUS_LINES } from '../lib/types'
import { formatTime12, toBanglaDigits } from '../lib/storage'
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
}

const LOG_OPTIONS: { key: Exclude<PrayerStatus, ''>; title: string; icon: string; hint: string }[] = [
  { key: 'jamaat', title: 'জামাতে', icon: 'mosque', hint: 'মসজিদে জামাতে পড়েছি' },
  { key: 'eka', title: 'একা', icon: 'home', hint: 'বাসায় একা পড়েছি' },
  { key: 'qaza', title: 'কাজা', icon: 'repeat', hint: 'পরে কাজা হিসেবে পড়েছি' },
]

export default function PrayerCard({ times, jamaat, status, onChange, loadFailed, onRetry }: Props) {
  const [sheet, setSheet] = useState<PrayerKey | null>(null)
  const [lastChange, setLastChange] = useState<{ key: PrayerKey; prev: PrayerStatus } | null>(null)
  const undoTimer = useRef<number | null>(null)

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

  // "আজ ২/৫" — jamaat or alone counts as prayed today.
  const doneCount = (Object.values(status) as PrayerStatus[]).filter(
    (s) => s === 'jamaat' || s === 'eka',
  ).length

  const pick = (key: PrayerKey, s: PrayerStatus) => {
    tapHaptic()
    setLastChange({ key, prev: status[key] })
    onChange(key, s)
    setSheet(null)
    // Clear the previous undo timer: without this, an earlier pick's
    // timeout fired 10s after *that* pick and hid a newer pick's undo.
    if (undoTimer.current !== null) window.clearTimeout(undoTimer.current)
    undoTimer.current = window.setTimeout(() => setLastChange(null), 10000)
  }

  const sheetPrayer = sheet ? PRAYERS.find((p) => p.key === sheet) : null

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
          const waqtStarted = times ? toMinutes(times[p.key]) <= nowMins : false
          // Fajr is the exception: its waqt ENDS at sunrise, long before
          // Dhuhr starts. Without this, the Fajr row kept showing
          // "এখন পড়ার সময়" all morning (currentKey stays 'fajr' until
          // Dhuhr) while the hero correctly said Fajr's waqt was over.
          const fajrEnded = p.key === 'fajr' && times ? nowMins >= toMinutes(times.sunrise) : false
          const isCurrent = p.key === currentKey && !fajrEnded
          const missed = waqtStarted && !cur && !isCurrent
          const prayed = cur === 'jamaat' || cur === 'eka' || cur === 'qaza'
          const end = times ? waqtEnd(p.key, times, times.fajr) : null
          // The row's state lives in ONE place, the left slot: a dot while
          // this waqt is running, a calm ✓ once prayed, ✗ if marked not
          // prayed, empty while upcoming. The full sentence stays in the
          // detail line below the name (mark stripped — the slot already
          // carries it — so it never reads "✓ ✓ …").
          const detail = cur
            ? STATUS_LINES[cur].replace(/^[✓✗] /, '')
            : isCurrent
              ? 'এখন পড়ার সময়'
              : missed
                ? 'ওয়াক্ত শেষ — কাজা পড়ে নিন'
                : end
                  ? `শেষ ${formatTime12(end)}${p.key === 'isha' ? ' (ভোর)' : ''}`
                  : ''
          return (
            <button
              key={p.key}
              type="button"
              className={`prayer-row ${isCurrent ? 'now' : ''} ${prayed ? 'done' : ''} ${cur === 'hoyni' ? 'not-prayed' : ''}`}
              onClick={() => setSheet(p.key)}
              aria-label={`${p.bn}, ওয়াক্ত ${times ? formatTime12(times[p.key]) : ''}, জামাত ${formatTime12(jamaat[p.key])}${cur ? `, ${STATUS_LINES[cur]}` : ''}`}
            >
              <span className="prayer-state" aria-hidden="true">
                {prayed ? '✓' : cur === 'hoyni' ? '✗' : isCurrent ? <span className="state-dot" /> : null}
              </span>
              <span className="prayer-main">
                <span className="prayer-name">{p.bn}</span>
                {detail ? (
                  <span className={`prayer-sub ${cur === 'hoyni' ? 'sub-hoyni' : cur === 'qaza' ? 'sub-qaza' : ''}`}>{detail}</span>
                ) : null}
              </span>
              <span className="prayer-times">
                <span className="prayer-waqt">{times ? formatTime12(times[p.key]) : '—'}</span>
                <span className="prayer-jamaat">জামাত {formatTime12(jamaat[p.key])}</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="day-progress">
        <span className="day-progress-text">আজ {toBanglaDigits(String(doneCount))}/৫</span>
        <div
          className="day-progress-track"
          role="progressbar"
          aria-valuenow={doneCount}
          aria-valuemin={0}
          aria-valuemax={5}
          aria-label={`আজ ${doneCount} ওয়াক্ত পড়া হয়েছে`}
        >
          <div className="day-progress-fill" style={{ width: `${(doneCount / 5) * 100}%` }} />
        </div>
      </div>

      {lastChange && (
        <div className="undo-row">
          <button type="button" className="btn-ghost" style={{ marginTop: 0 }} onClick={() => { onChange(lastChange.key, lastChange.prev); setLastChange(null) }}>
            <Icon name="undo" size={16} /> ভুল হয়েছে? আগের অবস্থায় ফেরান
          </button>
        </div>
      )}

      {sheet && sheetPrayer && (
        <div className="sheet-backdrop" onClick={() => setSheet(null)}>
          <div className="sheet" role="dialog" aria-label={`${sheetPrayer.bn} লগ করুন`} onClick={(e) => e.stopPropagation()}>
            <h2>{sheetPrayer.bn} — কীভাবে পড়লেন?</h2>
            <p className="muted">
              ওয়াক্ত {times ? formatTime12(times[sheetPrayer.key]) : ''} — শেষ{' '}
              {times ? formatTime12(waqtEnd(sheetPrayer.key, times, times.fajr)) : ''}
            </p>
            <div className="log-options">
              {LOG_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`log-opt ${status[sheetPrayer.key] === opt.key ? 'active' : ''}`}
                  onClick={() => pick(sheetPrayer.key, opt.key)}
                >
                  <span className="opt-icon" aria-hidden><Icon name={opt.icon} size={24} /></span>
                  <span>{opt.title}<small>{opt.hint}</small></span>
                </button>
              ))}
              <button type="button" className="log-opt" onClick={() => pick(sheetPrayer.key, 'hoyni')}>
                <span className="opt-icon" aria-hidden><Icon name="close" size={22} /></span>
                <span>পড়া হয়নি<small>এই ওয়াক্ত পড়া হয়নি</small></span>
              </button>
            </div>
            <button type="button" className="btn-ghost" onClick={() => setSheet(null)}>বন্ধ করুন</button>
          </div>
        </div>
      )}
    </section>
  )
}
