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
      <section className="card">
        <h2>জামাতের সময় কীভাবে কাজ করে</h2>
        <p className="muted">
          প্রতিটি নামাজের জামাতের সময় আপনার মসজিদের সময় অনুযায়ী বসান — মাগরিব
          নিজে থেকে ওয়াক্ত শুরুর ৫ মিনিট পর ধরা হয়, চাইলে সেটাও বদলাতে পারবেন।
          একাধিক মসজিদ থাকলে উপরে প্রোফাইল বদলে নিন; প্রতিটি প্রোফাইলের আলাদা
          জামাতের সময় সংরক্ষিত থাকে।
        </p>
      </section>
    </div>
  )
}
