import { useCallback, useEffect, useRef, useState } from 'react'
import { Geolocation } from '@capacitor/geolocation'
import type { LocationSetting } from '../lib/types'
import { CITIES } from '../lib/types'
import { toBanglaDigits } from '../lib/storage'
import Icon from '../components/Icon'

interface Props {
  location: LocationSetting
}

interface Mosque {
  name: string
  lat: number
  lon: number
  distanceKm: number
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function formatDistance(km: number): string {
  if (km < 1) {
    const m = Math.round((km * 1000) / 10) * 10
    return `${toBanglaDigits(String(m))} মিটার`
  }
  return `${toBanglaDigits(km.toFixed(1))} কিমি`
}

/** Coords for the current location setting, when known without asking. */
function knownCoords(location: LocationSetting): { lat: number; lon: number } | null {
  if (location.kind === 'gps' && location.latitude != null && location.longitude != null) {
    return { lat: location.latitude, lon: location.longitude }
  }
  if (location.kind === 'city') {
    const city = CITIES.find((c) => c.city === location.city)
    if (city) return { lat: city.lat, lon: city.lon }
  }
  return null
}

/**
 * কাছের মসজিদ — OpenStreetMap Overpass API (no key needed) for
 * amenity=place_of_worship + religion=muslim within ~3 km.
 */
export default function MosquesPage({ location }: Props) {
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(() => knownCoords(location))
  const [results, setResults] = useState<Mosque[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)
  const runId = useRef(0)

  const search = useCallback(async (pos: { lat: number; lon: number }) => {
    const id = ++runId.current
    setLoading(true)
    setError('')
    try {
      const query = `[out:json][timeout:25];(node["amenity"="place_of_worship"]["religion"="muslim"](around:3000,${pos.lat},${pos.lon});way["amenity"="place_of_worship"]["religion"="muslim"](around:3000,${pos.lat},${pos.lon}););out center 60;`
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
      })
      if (!res.ok) throw new Error('overpass')
      const json = await res.json()
      if (id !== runId.current) return
      const seen = new Set<string>()
      const list: Mosque[] = []
      for (const el of (json.elements ?? []) as Array<{
        lat?: number
        lon?: number
        center?: { lat: number; lon: number }
        tags?: { name?: string }
      }>) {
        const lat = el.lat ?? el.center?.lat
        const lon = el.lon ?? el.center?.lon
        if (lat == null || lon == null) continue
        const name = el.tags?.name?.trim() || 'মসজিদ'
        const dedupe = `${name}-${lat.toFixed(4)}-${lon.toFixed(4)}`
        if (seen.has(dedupe)) continue
        seen.add(dedupe)
        list.push({ name, lat, lon, distanceKm: haversineKm(pos.lat, pos.lon, lat, lon) })
      }
      list.sort((a, b) => a.distanceKm - b.distanceKm)
      setResults(list)
      setSearched(true)
    } catch {
      if (id !== runId.current) return
      setError('মসজিদের তালিকা আনা যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।')
      setSearched(true)
    } finally {
      if (id === runId.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (coords) void search(coords)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coords])

  const useGps = async () => {
    setError('')
    try {
      let lat: number
      let lon: number
      try {
        const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000 })
        lat = pos.coords.latitude
        lon = pos.coords.longitude
      } catch {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 }),
        )
        lat = pos.coords.latitude
        lon = pos.coords.longitude
      }
      setCoords({ lat, lon })
    } catch {
      setError('লোকেশন পাওয়া যায়নি — অনুমতি দিন, তারপর আবার চেষ্টা করুন।')
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h2 className="h2-icon"><Icon name="location-pin" size={20} /> কাছের মসজিদ</h2>
        <p className="muted">
          আপনার অবস্থান থেকে প্রায় ৩ কিমির মধ্যে থাকা মসজিদ (OpenStreetMap-এর তথ্য অনুযায়ী)।
        </p>
        {!coords ? (
          <>
            <p className="muted">
              বর্তমান লোকেশন ({location.label})-এর সঠিক অবস্থান জানা নেই — GPS দিয়ে খুঁজুন।
            </p>
            <button type="button" className="btn-primary" onClick={useGps}>
              <Icon name="locate" size={18} /> GPS দিয়ে আমার আশেপাশে খুঁজুন
            </button>
          </>
        ) : (
          <button type="button" className="btn-ghost" style={{ marginTop: 0 }} onClick={useGps}>
            <Icon name="locate" size={16} /> GPS দিয়ে আবার খুঁজুন
          </button>
        )}
        {error && <p className="error">{error}</p>}
        {loading && <p className="muted">মসজিদ খুঁজছি…</p>}
        {!loading && searched && !error && results.length === 0 && (
          <p className="gentle">
            ৩ কিমির মধ্যে কোনো মসজিদ পাওয়া যায়নি। OpenStreetMap-এ সব মসজিদের তথ্য নাও থাকতে
            পারে — এলাকার পরিচিত মসজিদটি map-এ যোগ করলে সবাই উপকৃত হবে।
          </p>
        )}
        <div className="mosque-list">
          {results.map((m, i) => (
            <div key={`${m.name}-${i}`} className="mosque-row">
              <div className="mosque-info">
                <span className="mosque-name"><Icon name="mosque" size={20} /> {m.name}</span>
                <span className="mosque-dist">{formatDistance(m.distanceKm)} দূরে</span>
              </div>
              <a
                className="mosque-map"
                href={`https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lon}`}
                target="_blank"
                rel="noreferrer"
              >
                Map-এ দেখুন
              </a>
            </div>
          ))}
        </div>
        {coords && results.length > 0 && (
          <p className="muted">তালিকাটি সবচেয়ে কাছের মসজিদ থেকে সাজানো।</p>
        )}
        {!coords && !error && (
          <p className="muted">টিপস: লোকেশন হিসেবে GPS বা বড় শহর বেছে নিলে এই তালিকা নিজে থেকেই আসে ({toBanglaDigits('3')} কিমি ব্যাসার্ধে)।</p>
        )}
      </section>
    </div>
  )
}
