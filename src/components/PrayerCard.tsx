import type { PrayerKey, PrayerStatus, PrayerTimes } from '../lib/types'
import { PRAYERS, STATUS_LABELS } from '../lib/types'
import { toBanglaDigits } from '../lib/storage'

interface Props {
  times: PrayerTimes | null
  status: Record<PrayerKey, PrayerStatus>
  onChange: (key: PrayerKey, status: PrayerStatus) => void
}

const OPTIONS: Exclude<PrayerStatus, ''>[] = ['jamaat', 'eka', 'qaza', 'hoyni']

export default function PrayerCard({ times, status, onChange }: Props) {
  return (
    <section className="card">
      <h2>আজকের নামাজ</h2>
      <p className="muted">প্রতিটি ওয়াক্ত পড়ার পর জামাত / একা / কাজা চিহ্ন দিন।</p>
      <div className="prayer-list">
        {PRAYERS.map((p) => {
          const cur = status[p.key]
          return (
            <div key={p.key} className={`prayer-row ${cur ? 'done-' + cur : ''}`}>
              <div className="prayer-info">
                <div className="prayer-name">{p.bn}</div>
                <div className="prayer-time">{times ? toBanglaDigits(times[p.key]) : '—'}</div>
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
