// Quiet one-line Qibla row under the five prayer rows on home — "One
// quiet day" means one line, not another card: a compass icon, the bearing
// and the distance. One tap opens the full Qibla page. The bearing comes
// from the same qiblaPosition helper as the Qibla card, so the two agree.
import { qiblaBearing, qiblaDistanceKm } from '../lib/prayerApi'
import { toBanglaDigits } from '../lib/storage'
import type { LocationSetting } from '../lib/types'
import Icon from './Icon'
import { qiblaPosition } from './Qibla'

interface Props {
  location: LocationSetting
  onOpen: () => void
}

export default function QiblaQuickRow({ location, onOpen }: Props) {
  const pos = qiblaPosition(location)
  const bearing = Math.round(qiblaBearing(pos.lat, pos.lon))
  const distance = qiblaDistanceKm(pos.lat, pos.lon)
  return (
    <button type="button" className="qibla-quick" onClick={onOpen} aria-label="কিবলার দিক দেখুন">
      <span className="qibla-quick-icon" aria-hidden>
        <Icon name="compass" size={20} />
      </span>
      <span className="qibla-quick-text">
        <span className="qibla-quick-label">কিবলা</span>
        <span className="qibla-quick-sub">
          {toBanglaDigits(String(bearing))}° · উত্তর থেকে · কাবা {toBanglaDigits(String(distance))} কিমি
        </span>
      </span>
      <Icon name="arrow-right" size={18} className="qibla-quick-chev" />
    </button>
  )
}
