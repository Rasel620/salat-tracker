import { useEffect, useState } from 'react'
import { qiblaBearing, qiblaDistanceKm } from '../lib/prayerApi'
import { toBanglaDigits } from '../lib/storage'
import { CITIES } from '../lib/types'
import type { LocationSetting } from '../lib/types'
import Icon from './Icon'

interface Props {
  location: LocationSetting
  /** Open the dial at once (full Qibla page); the home card stays collapsed. */
  openByDefault?: boolean
}

// Default: Dhaka (used for custom cities, whose coordinates are unknown).
const DEFAULT_POS = { lat: 23.8103, lon: 90.4125 }

/** Resolve the coordinates a location means — shared by the Qibla card
 *  and the quiet Qibla row on home, so the two can never disagree.
 *  GPS → exact coords; preset city → that city's coords (Sylhet 277.0°,
 *  Chattogram 279.3° — Dhaka's 277.6° is not right for them); anything
 *  else → Dhaka fallback. */
export function qiblaPosition(location: LocationSetting): { lat: number; lon: number } {
  const cityPos =
    location.kind === 'city'
      ? CITIES.find((c) => c.city === location.city)
      : undefined
  return location.kind === 'gps' && location.latitude != null && location.longitude != null
    ? { lat: location.latitude, lon: location.longitude }
    : cityPos
      ? { lat: cityPos.lat, lon: cityPos.lon }
      : DEFAULT_POS
}

export default function Qibla({ location, openByDefault = false }: Props) {
  const [heading, setHeading] = useState<number | null>(null)
  const [supported, setSupported] = useState(false)
  const [open, setOpen] = useState(openByDefault)

  const pos = qiblaPosition(location)
  const bearing = Math.round(qiblaBearing(pos.lat, pos.lon))
  const distance = qiblaDistanceKm(pos.lat, pos.lon)
  const facing = heading != null && Math.abs(((heading - bearing + 540) % 360) - 180) <= 10

  useEffect(() => {
    const handler = (e: DeviceOrientationEvent) => {
      const h = (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading
      if (typeof h === 'number') {
        setHeading(h)
        setSupported(true)
      } else if (typeof e.alpha === 'number') {
        setHeading((360 - e.alpha) % 360)
        setSupported(true)
      }
    }
    window.addEventListener('deviceorientation', handler)
    return () => window.removeEventListener('deviceorientation', handler)
  }, [])

  const requestPermission = async () => {
    const doe = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
    if (typeof doe.requestPermission === 'function') {
      try {
        const res = await doe.requestPermission()
        if (res === 'granted') setSupported(true)
      } catch {
        /* ignore */
      }
    }
  }

  /** iOS Safari-তেই শুধু কম্পাসের অনুমতি চাইতে হয় — Android-এ সেন্সর
   *  নিজে থেকেই চলে, ডেস্কটপে সেন্সরই নেই। অনুমতি চাওয়ার ব্যবস্থা না
   *  থাকলে বোতাম দেখিয়ে লাভ নেই — সেখানে শান্ত নির্দেশনা দেখাই। */
  const canRequestPermission =
    typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission === 'function'

  const dial = (
    <div className="qibla-dial">
      <svg width="180" height="180" viewBox="0 0 180 180" role="img" aria-label={`কিবলার দিক ${bearing} ডিগ্রি`}>
        <circle cx="90" cy="90" r="82" fill="var(--card-2)" stroke="var(--border)" strokeWidth="2" />
        {/* ডায়াল উল্টানো (১৮০°) — উত্তর নিচে, দক্ষিণ উপরে: ফোন/ল্যাপটপের
            স্ক্রিনের উপরের দিকটা দক্ষিণ হলে ব্যবহার করা সহজ হয়। তীর ও
            লাইভ সূচকও একই ১৮০° ঘোরে, তাই দিকের হিসাব বদলায় না। */}
        <text x="90" y="22" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--muted)">দক্ষিণ</text>
        <text x="90" y="158" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--muted)">উত্তর</text>
        <g transform={`rotate(${(bearing + 180) % 360} 90 90)`}>
          <path d="M90 18 L98 62 L90 54 L82 62 Z" fill="var(--accent)" />
          <g aria-hidden>
            <rect x="84" y="30" width="12" height="12" rx="1.5" fill="var(--text)" />
            <rect x="84" y="33.5" width="12" height="2.4" fill="var(--gold)" />
          </g>
        </g>
        {heading != null && (
          <g transform={`rotate(${(heading + 180) % 360} 90 90)`}>
            <line x1="90" y1="90" x2="90" y2="30" stroke="var(--amber)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="90" cy="90" r="6" fill="var(--amber)" />
          </g>
        )}
        <text className="bn-num" x="90" y="96" textAnchor="middle" fontSize="15" fontWeight="600" fill="var(--text)">{toBanglaDigits(String(bearing))}°</text>
      </svg>
      <div className="qibla-deg">কিবলা {toBanglaDigits(String(bearing))}° · উত্তর থেকে</div>
      <div className="muted" style={{ textAlign: 'center' }}>
        কাবা শরীফ পর্যন্ত দূরত্ব প্রায় {toBanglaDigits(String(distance))} কিমি
      </div>
      {facing ? (
        <div className="qibla-ok"><Icon name="check" size={17} /> আপনি কিবলার দিকে আছেন — আলহামদুলিল্লাহ</div>
      ) : heading != null ? (
        <div className="muted">সোনালি সূচকটি সবুজ কিবলা চিহ্নের দিকে ঘোরান</div>
      ) : (
        <div className="muted" style={{ textAlign: 'center' }}>
          ফোনটি সমতলে রেখে ৮ আকৃতিতে একবার ঘোরান — কম্পাস ক্যালিব্রেট হবে।
          {supported === false && canRequestPermission && (
            <button type="button" className="link-btn" onClick={requestPermission}>কম্পাস চালু করুন</button>
          )}
          {supported === false && !canRequestPermission && (
            <div style={{ marginTop: 6 }}>
              ফোনটি একটু নাড়িয়ে দেখুন — কম্পাস চালু হলে সোনালি সূচক ঘুরবে।
            </div>
          )}
        </div>
      )}
    </div>
  )

  return (
    <section className="card">
      <h2 className="h2-icon"><Icon name="kaaba" size={20} /> কিবলা</h2>
      <p className="muted">ট্যাপ করে পূর্ণ কিবলা কম্পাস খুলুন</p>
      {!open ? (
        <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
          কিবলার দিক দেখুন · {toBanglaDigits(String(bearing))}°
        </button>
      ) : (
        <>
          {dial}
          <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>বন্ধ করুন</button>
        </>
      )}
    </section>
  )
}
