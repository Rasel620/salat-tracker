// Full Qibla page — the compass opens directly (no extra tap), because
// this page exists for one job: show the direction. Reached from the
// drawer's প্রতিদিন group and from the quiet Qibla row under the prayer
// rows on home.
import Qibla from '../components/Qibla'
import type { LocationSetting } from '../lib/types'

interface Props {
  location: LocationSetting
}

export default function QiblaPage({ location }: Props) {
  return (
    <div className="page-stack">
      <Qibla location={location} openByDefault />
    </div>
  )
}
