import { useState } from 'react'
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
  /**
   * Home only: start as a one-line summary row so the whole Namaz tab
   * fits one screen (Rasel, 2026-12-12). Tap expands the full editor
   * in place; tap again collapses. Jamaat/Profiles pages stay open.
   */
  collapsible?: boolean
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
  collapsible,
}: Props) {
  const [open, setOpen] = useState(false)
  const isDefault =
    (Object.keys(DEFAULT_JAMAAT_TIMES) as PrayerKey[]).every(
      (k) => jamaat[k] === DEFAULT_JAMAAT_TIMES[k],
    )
  const heading = title ?? 'জামাতের সময়'
  const summary = PRAYERS.map(
    (p) => `${p.bn} ${formatTime12(p.key === 'maghrib' && !jamaat.maghrib ? maghribAuto : jamaat[p.key])}`,
  ).join(' · ')

  if (collapsible && !open) {
    return (
      <section className="card jamaat-collapsed">
        <button
          type="button"
          className="jamaat-summary"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          aria-label="জামাতের সময় বদলাতে খুলুন"
        >
          <span className="jamaat-summary-head">
            <span className="h2-icon jamaat-summary-title">
              <Icon name="users" size={20} /> {heading}
            </span>
            <Icon name="chevron-down" size={18} className="jamaat-summary-chev" />
          </span>
          <span className="jamaat-summary-times">{summary}</span>
        </button>
      </section>
    )
  }

  return (
    <section className="card">
      {collapsible ? (
        <button
          type="button"
          className="jamaat-summary-head jamaat-collapse-btn"
          onClick={() => setOpen(false)}
          aria-expanded={true}
          aria-label="জামাতের সময় বন্ধ করুন"
        >
          <span className="h2-icon jamaat-summary-title">
            <Icon name="users" size={20} /> {heading}
          </span>
          <Icon name="chevron-up" size={18} className="jamaat-summary-chev" />
        </button>
      ) : (
        <h2 className="h2-icon"><Icon name="users" size={20} /> {heading}</h2>
      )}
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
        আপনার মসজিদ অনুযায়ী জামাতের সময় বদলান।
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
