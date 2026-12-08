import type { JamaatTimes, MosqueProfile, PrayerKey, PrayerTimes } from '../lib/types'
import { DEFAULT_JAMAAT_TIMES, PRAYERS } from '../lib/types'
import { formatTime12 } from '../lib/storage'
import TimePicker12 from './TimePicker12'
import Icon from './Icon'

interface Props {
  jamaat: JamaatTimes
  /** Resolved auto Maghrib jamaat (waqt + 5 min) for "নিজে বসান". */
  maghribAuto: string
  onChange: (key: PrayerKey, value: string) => void
  onReset: () => void
  /** Today's waqt times, shown quietly as reference — jamaat is set after waqt. */
  waqt?: PrayerTimes | null
  /** Card heading override (Profiles page names the mosque). */
  title?: string
  /** Optional one-tap mosque profile switcher (Namaz tab). */
  profiles?: MosqueProfile[]
  activeProfileId?: string
  onSwitchProfile?: (id: string) => void
}

export default function JamaatSettings({
  jamaat,
  maghribAuto,
  onChange,
  onReset,
  waqt,
  title,
  profiles,
  activeProfileId,
  onSwitchProfile,
}: Props) {
  const isDefault =
    (Object.keys(DEFAULT_JAMAAT_TIMES) as PrayerKey[]).every(
      (k) => jamaat[k] === DEFAULT_JAMAAT_TIMES[k],
    )

  return (
    <section className="card">
      <h2 className="h2-icon"><Icon name="users" size={20} /> {title ?? 'জামাতের সময়'}</h2>
      {profiles && profiles.length > 1 && onSwitchProfile && (
        <div className="chip-row" role="group" aria-label="মসজিদ প্রোফাইল বদলান">
          <span className="chip-row-label">মসজিদ:</span>
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`cat-chip ${p.id === activeProfileId ? 'active' : ''}`}
              aria-pressed={p.id === activeProfileId}
              onClick={() => onSwitchProfile(p.id)}
            >
              <Icon name="mosque" size={16} /> {p.name}
            </button>
          ))}
        </div>
      )}
      <p className="muted">
        জামাতের সময় আপনার মসজিদ অনুযায়ী বদলান — একবার সেট করলে প্রতিদিন একই
        থাকবে। মাগরিব ডিফল্টভাবে ওয়াক্ত শুরুর ৫ মিনিট পর।
      </p>
      <div className="jamaat-list">
        {PRAYERS.map((p) => (
          <div key={p.key} className="jamaat-row">
            <div className="jamaat-row-head">
              <span className="jamaat-name">{p.bn}</span>
              {waqt && (
                <span className="jamaat-waqt">ওয়াক্ত {formatTime12(waqt[p.key])}</span>
              )}
            </div>
            {p.key === 'maghrib' && !jamaat.maghrib ? (
              <div className="jamaat-auto">
                <span>অটো · ওয়াক্তের ৫ মিনিট পর</span>
                <button
                  type="button"
                  className="link-btn jamaat-auto-btn"
                  onClick={() => onChange('maghrib', maghribAuto)}
                >
                  নিজে বসান
                </button>
              </div>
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
                    className="link-btn jamaat-auto-btn"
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
