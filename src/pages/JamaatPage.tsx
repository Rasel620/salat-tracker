// Standalone Jamaat times page — the same card that lives on the Namaz
// tab, so the time is edited in one place only. Drawer → প্রতিদিন →
// জামাতের সময় lands here; the mosque profile switcher stays inside the
// card, so a different mosque's times are one tap away.
import JamaatSettings from '../components/JamaatSettings'
import type { ProfilesState } from '../lib/storage'
import type { JamaatTimes, MosqueProfile, PrayerKey, PrayerTimes } from '../lib/types'

interface Props {
  jamaat: JamaatTimes
  maghribAuto: string
  /** Today's waqt times, shown as reference beside each jamaat row. */
  waqt: PrayerTimes | null
  onChange: (key: PrayerKey, value: string) => void
  onReset: () => void
  profiles: MosqueProfile[]
  activeProfileId: ProfilesState['activeId']
  onSwitchProfile: (id: string) => void
}

export default function JamaatPage({ jamaat, maghribAuto, waqt, onChange, onReset, profiles, activeProfileId, onSwitchProfile }: Props) {
  return (
    <div className="page-stack">
      <JamaatSettings
        jamaat={jamaat}
        maghribAuto={maghribAuto}
        waqt={waqt}
        onChange={onChange}
        onReset={onReset}
        profiles={profiles}
        activeProfileId={activeProfileId}
        onSwitchProfile={onSwitchProfile}
      />
    </div>
  )
}
