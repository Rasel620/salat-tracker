import { useState } from 'react'
import type { JamaatTimes, PrayerKey, PrayerStatus, PrayerTimes } from '../lib/types'
import { PRAYERS, STATUS_LABELS } from '../lib/types'
import { toBanglaDigits } from '../lib/storage'

interface Props {
  times: PrayerTimes | null
  jamaat: Record<PrayerKey, string>
  jamaatRaw: JamaatTimes
  status: Record<PrayerKey, PrayerStatus>
  onChange: (key: PrayerKey, status: PrayerStatus) => void
  onChangeJamaat: (key: PrayerKey, value: string) => void
}

const OPTIONS: Exclude<PrayerStatus, ''>[] = ['jamaat', 'eka', 'qaza', 'hoyni']

export default function PrayerCard({ times, jamaat, jamaatRaw, status, onChange, onChangeJamaat }: Props) {
  const [editing, setEditing] = useState<PrayerKey | null>(null)

  return (
    <section className="card">
      <h2>আজকের নামাজ</h2>
      <p className="muted">
        ওয়াক্ত শুরুর সময় আর জামাতের সময় — দুটোই দেখে নিন। জামাতের সময়ে ট্যাপ
        করে আপনার মসজিদ অনুযায়ী বদলাতে পারবেন।
      </p>
      <div className="prayer-list">
        {PRAYERS.map((p) => {
          const cur = status[p.key]
          const isAutoMaghrib = p.key === 'maghrib' && !jamaatRaw.maghrib
          return (
            <div key={p.key} className={`prayer-row ${cur ? 'done-' + cur : ''}`}>
              <div className="prayer-head">
                <div className="prayer-name">{p.bn}</div>
                <div className="prayer-times">
                  <span className="time-block">
                    <span className="time-label">ওয়াক্ত শুরু</span>
                    <span className="time-value">{times ? toBanglaDigits(times[p.key]) : '—'}</span>
                  </span>
                  <span className="time-block jamaat-block">
                    <span className="time-label">জামাত{isAutoMaghrib ? ' · অটো' : ''}</span>
                    {editing === p.key ? (
                      <span className="jamaat-edit">
                        <input
                          type="time"
                          autoFocus
                          value={jamaatRaw[p.key] || jamaat[p.key]}
                          aria-label={`${p.bn} জামাতের সময়`}
                          onChange={(e) => onChangeJamaat(p.key, e.target.value)}
                          onBlur={() => setEditing(null)}
                        />
                        {p.key === 'maghrib' && (
                          <button
                            type="button"
                            className="link-btn"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              onChangeJamaat('maghrib', '')
                              setEditing(null)
                            }}
                          >
                            অটো করুন
                          </button>
                        )}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="time-value jamaat-time-btn"
                        title="জামাতের সময় বদলান"
                        onClick={() => setEditing(p.key)}
                      >
                        {toBanglaDigits(jamaat[p.key])} ✏️
                      </button>
                    )}
                  </span>
                </div>
              </div>
              <div className="status-btns">
                {OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`status-btn ${cur === opt ? 'active-' + opt : ''}`}
                    onClick={() => onChange(p.key, cur === opt ? '' : opt)}
                  >
                    {STATUS_LABELS[opt]}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
