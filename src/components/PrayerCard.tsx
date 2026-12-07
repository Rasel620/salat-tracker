import { useMemo, useRef, useState } from 'react'
import type { JamaatTimes, PrayerKey, PrayerStatus, PrayerTimes } from '../lib/types'
import { PRAYERS, STATUS_LINES } from '../lib/types'
import { dateKey, formatTime12, getAllDays, toBanglaDigits } from '../lib/storage'
import { toMinutes, waqtEnd } from '../lib/prayerApi'
import { tapHaptic } from '../lib/haptics'
import TimePicker12 from './TimePicker12'
import Icon from './Icon'

interface Props {
  times: PrayerTimes | null
  jamaat: Record<PrayerKey, string>
  jamaatRaw: JamaatTimes
  status: Record<PrayerKey, PrayerStatus>
  onChange: (key: PrayerKey, status: PrayerStatus) => void
  onChangeJamaat: (key: PrayerKey, value: string) => void
}

const ARABIC: Record<PrayerKey, string> = {
  fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
}

const LOG_OPTIONS: { key: Exclude<PrayerStatus, ''>; title: string; icon: string; hint: string }[] = [
  { key: 'jamaat', title: 'জামাতে', icon: 'mosque', hint: 'মসজিদে জামাতে পড়েছি' },
  { key: 'eka', title: 'একা', icon: 'home', hint: 'বাসায় একা পড়েছি' },
  { key: 'qaza', title: 'কাজা', icon: 'repeat', hint: 'পরে কাজা হিসেবে পড়েছি' },
]

export default function PrayerCard({ times, jamaat, jamaatRaw, status, onChange, onChangeJamaat }: Props) {
  const [editing, setEditing] = useState<PrayerKey | null>(null)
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

  const week = useMemo(() => {
    const all = getAllDays()
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - i))
      const log = all[dateKey(d)]
      const n = log ? (Object.values(log.prayers) as string[]).filter((s) => s === 'jamaat' || s === 'eka').length : 0
      const bnDay = d.toLocaleDateString('bn-BD', { weekday: 'short' })
      return { key: dateKey(d), label: bnDay, n, today: i === 6 }
    })
    // Recompute when today's log changes — with [] this strip never
    // updated after logging a prayer until the page was reloaded.
  }, [status])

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

  return (
    <section className="card">
      <h2>আজকের নামাজ</h2>
      <p className="muted">
        ওয়াক্ত শুরুর সময়, শেষ হওয়ার সময় আর জামাতের সময় — সবই দেখে নিন। নামাজের সারিতে ট্যাপ
        করলে লগ করার অপশন আসবে; জামাতের সময়ে ট্যাপ করে মসজিদ অনুযায়ী বদলান।
      </p>

      <div className="week-strip" aria-label="গত ৭ দিনের এক নজর">
        {week.map((d) => (
          <div key={d.key} className="week-day">
            {d.label}
            <div className={`week-dot ${d.n >= 5 ? 'full' : d.n > 0 ? 'part' : ''} ${d.today ? 'today' : ''}`} title={`${d.label}: ${toBanglaDigits(`${d.n}/5`)} ওয়াক্ত পড়া হয়েছে`}>
              {d.n > 0 ? toBanglaDigits(String(d.n)) : '·'}
            </div>
          </div>
        ))}
      </div>

      <div className="prayer-list">
        {PRAYERS.map((p) => {
          const cur = status[p.key]
          const isAutoMaghrib = p.key === 'maghrib' && !jamaatRaw.maghrib
          const waqtStarted = times ? toMinutes(times[p.key]) <= nowMins : false
          // Fajr is the exception: its waqt ENDS at sunrise, long before
          // Dhuhr starts. Without this, the Fajr row kept showing
          // "এখন পড়ার সময়" all morning (currentKey stays 'fajr' until
          // Dhuhr) while the hero correctly said Fajr's waqt was over.
          const fajrEnded = p.key === 'fajr' && times ? nowMins >= toMinutes(times.sunrise) : false
          const isCurrent = p.key === currentKey && !fajrEnded
          const missed = waqtStarted && !cur && !isCurrent
          return (
            <button
              key={p.key}
              type="button"
              className={`prayer-row ${cur ? 'done-' + cur : ''} ${isCurrent && !cur ? 'current' : ''} ${missed ? 'missed' : ''}`}
              onClick={() => setSheet(p.key)}
            >
              <span className="prayer-head">
                <span className="prayer-name">
                  {p.bn}
                  <span className="ar">{ARABIC[p.key]}</span>
                </span>
                <span className={`prayer-times ${editing === p.key ? 'editing' : ''}`}>
                  <span className="time-block">
                    <span className="time-label">ওয়াক্ত শুরু</span>
                    <span className="time-value">{times ? formatTime12(times[p.key]) : '—'}</span>
                    <span className="time-end">
                      শেষ {times ? formatTime12(waqtEnd(p.key, times, times.fajr)) : '—'}
                      {p.key === 'isha' ? ' (ভোর)' : ''}
                    </span>
                  </span>
                  <span className="time-block jamaat-block">
                    <span className="time-label">জামাত{isAutoMaghrib ? ' · অটো' : ''}</span>
                    {editing === p.key ? (
                      <span className="jamaat-edit" onClick={(e) => e.stopPropagation()}>
                        <TimePicker12
                          autoFocus
                          value={jamaatRaw[p.key] || jamaat[p.key]}
                          ariaLabel={`${p.bn} জামাতের সময়`}
                          onChange={(v) => onChangeJamaat(p.key, v)}
                          onDone={() => setEditing(null)}
                        />
                        {p.key === 'maghrib' && (
                          <button
                            type="button"
                            className="link-btn"
                            onClick={() => { onChangeJamaat('maghrib', ''); setEditing(null) }}
                          >
                            অটো করুন
                          </button>
                        )}
                      </span>
                    ) : (
                      <span
                        className="time-value jamaat-time-btn"
                        role="button"
                        tabIndex={0}
                        title="জামাতের সময় বদলান"
                        onClick={(e) => { e.stopPropagation(); setEditing(p.key) }}
                      >
                        {formatTime12(jamaat[p.key])} <Icon name="edit" size={15} />
                      </span>
                    )}
                  </span>
                </span>
              </span>
              {cur ? (
                <span className={`prayer-status-line ${cur === 'hoyni' ? 'status-hoyni' : cur === 'qaza' ? 'status-qaza' : ''}`}>{STATUS_LINES[cur]}</span>
              ) : isCurrent ? (
                <span className="prayer-hint" style={{ color: 'var(--accent-ink)' }}>এখন পড়ার সময় — ট্যাপ করে লগ করুন</span>
              ) : missed ? (
                <span className="prayer-hint">ওয়াক্ত চলে গেছে — কাজা পড়ে নিন, ইনশাআল্লাহ পরের ওয়াক্ত থেকে আবার শুরু করুন</span>
              ) : (
                <span className="prayer-hint" style={{ color: 'var(--muted)', fontWeight: 500 }}>এখনো লগ করা হয়নি — ট্যাপ করে লগ করুন</span>
              )}
            </button>
          )
        })}
      </div>

      {lastChange && (
        <div className="undo-row">
          <button type="button" className="btn-ghost" style={{ marginTop: 0 }} onClick={() => { onChange(lastChange.key, lastChange.prev); setLastChange(null) }}>
            <Icon name="undo" size={16} /> ভুল হয়েছে? আগের অবস্থায় ফেরান
          </button>
        </div>
      )}
      <p className="gentle">একদিন মিস মানেই শেষ নয় — পরের নামাজ থেকে আবার শুরু করুন</p>

      {sheet && sheetPrayer && (
        <div className="sheet-backdrop" onClick={() => setSheet(null)}>
          <div className="sheet" role="dialog" aria-label={`${sheetPrayer.bn} লগ করুন`} onClick={(e) => e.stopPropagation()}>
            <h2>{sheetPrayer.bn} — কীভাবে পড়লেন?</h2>
            <p className="muted">
              ওয়াক্ত {times ? formatTime12(times[sheetPrayer.key]) : ''} — শেষ{' '}
              {times ? formatTime12(waqtEnd(sheetPrayer.key, times, times.fajr)) : ''} · জামাত{' '}
              {formatTime12(jamaat[sheetPrayer.key])}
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
