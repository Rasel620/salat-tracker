// Quiet one-line Qibla row under the five prayer rows on home — "One
// quiet day" means one line, not another card: a compass icon, the bearing
// and the distance. One tap opens the full Qibla page. The bearing comes
// from the same qiblaPosition helper as the Qibla card, so the two agree.
// The day's progress ("আজ ২/৫" + thin track) lives in this same row
// (2026-12-12, Rasel: whole Namaz tab on one screen) instead of its own
// line under the prayer list.
import { qiblaBearing, qiblaDistanceKm } from '../lib/prayerApi'
import { toBanglaDigits } from '../lib/storage'
import type { LocationSetting } from '../lib/types'
import Icon from './Icon'
import { qiblaPosition } from './Qibla'

interface Props {
  location: LocationSetting
  doneCount: number
  onOpen: () => void
}

export default function QiblaQuickRow({ location, doneCount, onOpen }: Props) {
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
      <span className="qibla-quick-progress" aria-label={`আজ ${toBanglaDigits(String(doneCount))}টি নামাজ পড়া হয়েছে`}>
        <span className="day-progress-text">আজ {toBanglaDigits(String(doneCount))}/৫</span>
        <span
          className="day-progress-track"
          role="progressbar"
          aria-valuenow={doneCount}
          aria-valuemin={0}
          aria-valuemax={5}
        >
          <span className="day-progress-fill" style={{ width: `${(doneCount / 5) * 100}%` }} />
        </span>
      </span>
      <Icon name="arrow-right" size={18} className="qibla-quick-chev" />
    </button>
  )
}
