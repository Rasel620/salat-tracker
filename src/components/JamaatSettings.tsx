import type { JamaatTimes, PrayerKey } from '../lib/types'
import { DEFAULT_JAMAAT_TIMES, PRAYERS } from '../lib/types'
import TimePicker12 from './TimePicker12'

interface Props {
  jamaat: JamaatTimes
  /** Resolved auto Maghrib jamaat (waqt + 5 min) for "নিজে বসান". */
  maghribAuto: string
  onChange: (key: PrayerKey, value: string) => void
  onReset: () => void
}

export default function JamaatSettings({ jamaat, maghribAuto, onChange, onReset }: Props) {
  const isDefault =
    (Object.keys(DEFAULT_JAMAAT_TIMES) as PrayerKey[]).every(
      (k) => jamaat[k] === DEFAULT_JAMAAT_TIMES[k],
    )

  return (
    <section className="card">
      <h2>জামাতের সময়</h2>
      <p className="muted">
        জামাতের সময় আপনার মসজিদ অনুযায়ী বদলান — একবার সেট করলে প্রতিদিন একই
        থাকবে। মাগরিব ডিফল্টভাবে ওয়াক্ত শুরুর ৫ মিনিট পর।
      </p>
      <div className="jamaat-list">
        {PRAYERS.map((p) => (
          <div key={p.key} className="jamaat-row">
            <span className="jamaat-name">{p.bn}</span>
            {p.key === 'maghrib' && !jamaat.maghrib ? (
              <span className="jamaat-auto">
                অটো · ওয়াক্তের ৫ মিনিট পর
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => onChange('maghrib', maghribAuto)}
                >
                  নিজে বসান
                </button>
              </span>
            ) : (
              <span className="jamaat-edit">
                <TimePicker12
                  value={jamaat[p.key]}
                  ariaLabel={`${p.bn} জামাতের সময়`}
                  onChange={(v) => onChange(p.key, v)}
                />
                {p.key === 'maghrib' && (
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => onChange('maghrib', '')}
                  >
                    অটো করুন
                  </button>
                )}
              </span>
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn-ghost"
        disabled={isDefault}
        onClick={onReset}
      >
        ডিফল্ট সময়ে ফিরুন
      </button>
    </section>
  )
}
