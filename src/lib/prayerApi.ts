import type { LocationSetting, PrayerKey, PrayerTimes } from './types'

// Fallback times for Dhaka (approx.) when the API is unreachable.
const FALLBACK: PrayerTimes = {
  fajr: '05:06',
  dhuhr: '11:49',
  asr: '15:35',
  maghrib: '17:11',
  isha: '18:31',
  hijri: '',
  date: '',
}

function clean(t: string): string {
  return t.replace(/\s*\(.*\)\s*/, '').trim().slice(0, 5)
}

export async function fetchPrayerTimes(loc: LocationSetting, date: Date = new Date()): Promise<PrayerTimes> {
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yyyy = date.getFullYear()
  const stamp = `${dd}-${mm}-${yyyy}`
  try {
    let url: string
    if (loc.kind === 'gps' && loc.latitude != null && loc.longitude != null) {
      url = `https://api.aladhan.com/v1/timings/${stamp}?latitude=${loc.latitude}&longitude=${loc.longitude}&method=2`
    } else {
      const city = encodeURIComponent(loc.city ?? 'Dhaka')
      const country = encodeURIComponent(loc.country ?? 'Bangladesh')
      url = `https://api.aladhan.com/v1/timingsByCity/${stamp}?city=${city}&country=${country}&method=2`
    }
    const res = await fetch(url)
    if (!res.ok) throw new Error('API error')
    const json = await res.json()
    const t = json.data.timings
    const h = json.data.date.hijri
    return {
      fajr: clean(t.Fajr),
      dhuhr: clean(t.Dhuhr),
      asr: clean(t.Asr),
      maghrib: clean(t.Maghrib),
      isha: clean(t.Isha),
      hijri: `${h.day} ${h.month.en} ${h.year} হিজরি`,
      date: json.data.date.gregorian.date,
    }
  } catch {
    return { ...FALLBACK }
  }
}

/** Minutes from midnight for "HH:MM". */
export function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + (m || 0)
}

/** "HH:MM" shifted by `mins` minutes (wraps past midnight). */
export function addMinutes(t: string, mins: number): string {
  const total = ((toMinutes(t) + mins) % (24 * 60) + 24 * 60) % (24 * 60)
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Resolve stored jamaat times against today's waqt times.
 *  Maghrib with '' stored means auto: waqt start + 5 minutes. */
export function resolveJamaatTimes(
  waqt: PrayerTimes | null,
  stored: Record<PrayerKey, string>,
): Record<PrayerKey, string> {
  const maghrib = stored.maghrib
    ? stored.maghrib
    : waqt
      ? addMinutes(waqt.maghrib, 5)
      : '17:16'
  return { ...stored, maghrib }
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}
