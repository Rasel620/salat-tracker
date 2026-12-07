import type { LocationSetting } from './types'

/**
 * Reverse geocoding for GPS locations — turns coordinates into the real
 * place name shown in the hero location chip ("Tangail · বদলান").
 *
 * Service: OpenStreetMap Nominatim reverse lookup (free, no API key).
 * One call per GPS fix at most; the resolved name is stored with the
 * coordinates (LocationSetting.resolvedAt) so reloads never re-fetch.
 * Nominatim's usage policy asks for at most 1 request/second — the app
 * makes at most one call per GPS tap / one backfill per app start.
 */

/** Fallback chip label for a GPS fix when no place name could be found. */
export const GPS_FALLBACK_LABEL = 'GPS অবস্থান'

/** Re-resolve only when the fix moved this far from the last resolved point. */
const RESOLVE_MIN_MOVE_KM = 1

function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const r = 6371
  const dLat = ((bLat - aLat) * Math.PI) / 180
  const dLon = ((bLon - aLon) * Math.PI) / 180
  const la1 = (aLat * Math.PI) / 180
  const la2 = (bLat * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  return 2 * r * Math.asin(Math.sqrt(h))
}

interface NominatimAddress {
  city?: string
  town?: string
  village?: string
  municipality?: string
  county?: string
  state_district?: string
  state?: string
}

/** Prefer the most specific place level Nominatim returns for the point. */
function pickPlaceName(address: NominatimAddress | undefined): string | null {
  if (!address) return null
  const name =
    address.city ??
    address.town ??
    address.village ??
    address.municipality ??
    address.county ??
    address.state_district ??
    address.state ??
    null
  return name?.trim() ? name.trim() : null
}

/**
 * Nominatim returns proper-cased names ("Tangail"). Guard against a
 * lowercase raw string slipping through: title-case it so the chip never
 * shows a raw lowercase name.
 */
function normaliseName(name: string): string {
  const clean = name.trim().replace(/\s+/g, ' ')
  if (!clean) return clean
  if (/[A-Z]/.test(clean)) return clean
  return clean
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ')
}

/** One reverse lookup. Returns the place name, or null on any failure. */
export async function reverseGeocode(lat: number, lon: number): Promise<string | null> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 8000)
  try {
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2` +
      `&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}` +
      `&zoom=10&accept-language=en`
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!res.ok) return null
    const json = (await res.json()) as { address?: NominatimAddress }
    const name = pickPlaceName(json.address)
    return name ? normaliseName(name) : null
  } catch {
    // Offline, timeout, or blocked — caller falls back to GPS_FALLBACK_LABEL.
    return null
  } finally {
    window.clearTimeout(timer)
  }
}

export interface ResolvedGps {
  label: string
  resolvedAt: { lat: number; lon: number }
}

/**
 * Resolve the display name for a GPS fix, reusing the stored name when the
 * fix is close to the point it was resolved at (moved < ~1 km).
 * Never returns a stale preset-city name for a GPS fix: on any failure the
 * label is GPS_FALLBACK_LABEL.
 */
export async function resolveGpsName(
  lat: number,
  lon: number,
  current: LocationSetting,
): Promise<ResolvedGps> {
  const resolvedAt = { lat, lon }
  if (
    current.kind === 'gps' &&
    current.resolvedAt &&
    current.label &&
    current.label !== 'আমার লোকেশন' &&
    current.label !== GPS_FALLBACK_LABEL &&
    haversineKm(lat, lon, current.resolvedAt.lat, current.resolvedAt.lon) < RESOLVE_MIN_MOVE_KM
  ) {
    return { label: current.label, resolvedAt: current.resolvedAt }
  }
  const name = await reverseGeocode(lat, lon)
  return { label: name ?? GPS_FALLBACK_LABEL, resolvedAt }
}
