import { useState } from 'react'
import { Geolocation } from '@capacitor/geolocation'
import type { LocationSetting } from '../lib/types'
import { CITIES } from '../lib/types'
import { resolveGpsName } from '../lib/geocode'
import Icon from './Icon'

interface Props {
  current: LocationSetting
  onSave: (loc: LocationSetting) => void
  onClose: () => void
}

export default function LocationPicker({ current, onSave, onClose }: Props) {
  const [custom, setCustom] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Plain-Bangla reason for a GPS failure, from the GeolocationPositionError
  // code (1 = denied, 2 = unavailable, 3 = timeout). Capacitor's plugin
  // error may carry no code, so the message text is checked as a fallback.
  function gpsErrorMessage(err: unknown): string {
    const code = (err as { code?: number } | null)?.code
    const msg = ((err as { message?: string } | null)?.message ?? '').toLowerCase()
    if (code === 1 || msg.includes('denied') || msg.includes('permission')) {
      return 'ব্রাউজার/ফোনের সেটিংসে লোকেশন অনুমতি বন্ধ আছে — অনুমতি দিয়ে আবার চেষ্টা করুন।'
    }
    if (code === 3 || msg.includes('timeout') || msg.includes('timed out')) {
      return 'লোকেশন পেতে দেরি হচ্ছে — আবার চেষ্টা করুন।'
    }
    // code 2, or anything unrecognised: never leave the user stuck — the
    // city list right below is the one-tap fallback.
    return 'এই মুহূর্তে লোকেশন পাওয়া যাচ্ছে না — শহর বেছে নিন অথবা আবার চেষ্টা করুন।'
  }

  async function useGps() {
    setBusy(true)
    setError('')
    try {
      let lat: number
      let lon: number
      try {
        const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000 })
        lat = pos.coords.latitude
        lon = pos.coords.longitude
      } catch {
        // Browser fallback when Capacitor plugin is unavailable (web).
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 }),
        )
        lat = pos.coords.latitude
        lon = pos.coords.longitude
      }
      // Resolve the real place name for these coordinates (Nominatim,
      // cached per ~1 km in the stored setting) so the hero chip shows the
      // current location's name — never a stale preset name. On failure the
      // label falls back to "GPS অবস্থান".
      const resolved = await resolveGpsName(lat, lon, current)
      onSave({ label: resolved.label, kind: 'gps', latitude: lat, longitude: lon, resolvedAt: resolved.resolvedAt })
    } catch (err) {
      setError(gpsErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h2>লোকেশন বদলান</h2>
        <p className="muted">আপনার লোকেশন অনুযায়ী নামাজের সময় দেখানো হবে।</p>
        <button className="btn-primary" type="button" onClick={useGps} disabled={busy}>
          {busy
            ? <span className="spinner" aria-hidden="true" />
            : <Icon name="locate" size={18} />}
          {busy ? 'লোকেশন খোঁজা হচ্ছে…' : 'GPS দিয়ে আমার লোকেশন'}
        </button>
        {error && (
          <div className="gps-error" role="alert">
            <p className="error">{error}</p>
            <button className="btn-ghost" type="button" onClick={useGps} disabled={busy}>
              <Icon name="refresh" size={16} /> আবার চেষ্টা করুন
            </button>
          </div>
        )}
        <h3>শহর বেছে নিন</h3>
        <div className="city-grid">
          {CITIES.map((c) => (
            <button
              key={c.city}
              type="button"
              className={`city-btn ${current.city === c.city ? 'active' : ''}`}
              onClick={() => onSave({ label: c.label, kind: 'city', city: c.city, country: 'Bangladesh' })}
            >
              {c.label}
            </button>
          ))}
        </div>
        <h3>বাংলাদেশের অন্য শহর</h3>
        <div className="custom-row">
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="বাংলাদেশের শহরের নাম লিখুন (যেমন: Cox's Bazar)"
            aria-label="শহরের নাম"
          />
          <button
            type="button"
            className="btn-primary"
            disabled={!custom.trim()}
            onClick={() => onSave({ label: custom.trim(), kind: 'city', city: custom.trim(), country: 'Bangladesh' })}
          >
            সেট করুন
          </button>
        </div>
        <button className="btn-ghost" type="button" onClick={onClose}>বন্ধ করুন</button>
      </div>
    </div>
  )
}
