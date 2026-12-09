import type { CalendarDay, LocationSetting, PrayerKey, PrayerTimes } from './types'
import { HIJRI_MONTHS_BN } from './islamicDates'

/** Aladhan-এর হিজরি মাসের নম্বর থেকে বাংলায় মাসের নাম — ইংরেজি মাসের
 *  নাম ব্যবহারকারীকে দেখানো হয় না। */
function hijriMonthBn(monthNumber: unknown, monthEn: unknown): string {
  const n = Number(monthNumber)
  if (Number.isFinite(n) && n >= 1 && n <= 12) return HIJRI_MONTHS_BN[n - 1]
  return typeof monthEn === 'string' ? monthEn : ''
}

// Fallback times for Dhaka (approx.) when the API is unreachable.
// Matches Aladhan method 1 (Karachi) + Hanafi Asr, so offline times agree
// with the live ones.
const FALLBACK: PrayerTimes = {
  fajr: '05:06',
  sunrise: '06:28',
  dhuhr: '11:49',
  asr: '15:36',
  maghrib: '17:11',
  isha: '18:31',
  imsak: '04:56',
  hijriMonth: 0,
  hijriDay: 0,
  hijri: '',
  date: '',
}

function clean(t: string): string {
  return t.replace(/\s*\(.*\)\s*/, '').trim().slice(0, 5)
}

/** Live fetch that returns null on any failure, so callers can tell a real
 *  fetch from the offline fallback and keep showing cached times instead
 *  of silently replacing them with approximate Dhaka times. */
export async function fetchPrayerTimesLive(loc: LocationSetting, date: Date = new Date()): Promise<PrayerTimes | null> {
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yyyy = date.getFullYear()
  const stamp = `${dd}-${mm}-${yyyy}`
  try {
    let url: string
    // Bangladesh: method 1 (University of Islamic Sciences, Karachi) +
    // school=1 (Hanafi Asr). Verified live 2026-12-05 for Dhaka:
    // method 2 (ISNA) gives Fajr 05:20 / Asr 14:51 (Shafi) / Isha 18:18,
    // while method 1 + Hanafi gives Fajr 05:06 / Asr 15:36 / Isha 18:31 —
    // the timetable Bangladeshi mosques use.
    if (loc.kind === 'gps' && loc.latitude != null && loc.longitude != null) {
      url = `https://api.aladhan.com/v1/timings/${stamp}?latitude=${loc.latitude}&longitude=${loc.longitude}&method=1&school=1`
    } else {
      const city = encodeURIComponent(loc.city ?? 'Dhaka')
      const country = encodeURIComponent(loc.country ?? 'Bangladesh')
      url = `https://api.aladhan.com/v1/timingsByCity/${stamp}?city=${city}&country=${country}&method=1&school=1`
    }
    const res = await fetch(url)
    if (!res.ok) return null
    const json = await res.json()
    const t = json.data.timings
    const h = json.data.date.hijri
    return {
      fajr: clean(t.Fajr),
      sunrise: clean(t.Sunrise),
      dhuhr: clean(t.Dhuhr),
      asr: clean(t.Asr),
      maghrib: clean(t.Maghrib),
      isha: clean(t.Isha),
      imsak: clean(t.Imsak ?? t.Fajr),
      hijriMonth: Number(h?.month?.number) || 0,
      hijriDay: Number(h?.day) || 0,
      hijri: `${h.day} ${hijriMonthBn(h?.month?.number, h?.month?.en)} ${h.year} হিজরি`,
      date: json.data.date.gregorian.date,
    }
  } catch {
    return null
  }
}

export async function fetchPrayerTimes(loc: LocationSetting, date: Date = new Date()): Promise<PrayerTimes> {
  return (await fetchPrayerTimesLive(loc, date)) ?? { ...FALLBACK }
}

/** Full month of prayer times for the Calendar page (Aladhan calendar
 *  endpoints, same method/school as the daily fetch). Returns [] on error. */
export async function fetchMonthCalendar(
  loc: LocationSetting,
  year: number,
  month: number, // 1–12
): Promise<CalendarDay[]> {
  try {
    let url: string
    if (loc.kind === 'gps' && loc.latitude != null && loc.longitude != null) {
      url = `https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${loc.latitude}&longitude=${loc.longitude}&method=1&school=1`
    } else {
      const city = encodeURIComponent(loc.city ?? 'Dhaka')
      const country = encodeURIComponent(loc.country ?? 'Bangladesh')
      url = `https://api.aladhan.com/v1/calendarByCity/${year}/${month}?city=${city}&country=${country}&method=1&school=1`
    }
    const res = await fetch(url)
    if (!res.ok) throw new Error('API error')
    const json = await res.json()
    const days: unknown[] = Array.isArray(json.data) ? json.data : []
    return days.map((raw) => {
      const d = raw as {
        timings: Record<string, string>
        date: {
          gregorian: { date: string; day: string }
          hijri: { day: string; month: { en: string; number: number }; year: string }
        }
      }
      const t = d.timings
      return {
        date: d.date.gregorian.date,
        day: Number(d.date.gregorian.day) || 0,
        hijriLabel: `${d.date.hijri.day} ${hijriMonthBn(d.date.hijri.month.number, d.date.hijri.month.en)}`,
        fajr: clean(t.Fajr),
        sunrise: clean(t.Sunrise),
        dhuhr: clean(t.Dhuhr),
        asr: clean(t.Asr),
        maghrib: clean(t.Maghrib),
        isha: clean(t.Isha),
      }
    })
  } catch {
    return []
  }
}

/** When a prayer's waqt ENDS ("HH:MM"):
 *  Fajr → Sunrise, Dhuhr → Asr start, Asr → Maghrib start,
 *  Maghrib → Isha start, Isha → next day's Fajr.
 *  `nextFajr` is tomorrow's Fajr when known; callers that only have
 *  today's times pass today's Fajr (it shifts by ~1 minute a day).
 *  Every end is after its start on the day's clock except Isha's,
 *  which falls after midnight — callers building a Date from it must
 *  add a day for Isha. */
export function waqtEnd(key: PrayerKey, times: PrayerTimes, nextFajr?: string): string {
  switch (key) {
    case 'fajr':
      return times.sunrise
    case 'dhuhr':
      return times.asr
    case 'asr':
      return times.maghrib
    case 'maghrib':
      return times.isha
    case 'isha':
      return nextFajr ?? times.fajr
  }
}

/** Minutes from midnight for "HH:MM". */
export function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + (m || 0)
}

/** Last third of the night: from Maghrib to next Fajr, last third starts at
 *  Maghrib + 2/3 of the night. Returns "HH:MM". */
export function lastThirdStart(maghrib: string, nextFajr: string): string {
  const night = (toMinutes(nextFajr) + 24 * 60 - toMinutes(maghrib)) % (24 * 60)
  return addMinutes(maghrib, Math.round((night * 2) / 3))
}

const KAABA = { lat: 21.4225, lon: 39.8262 }
const toRad = (d: number) => (d * Math.PI) / 180
const toDeg = (r: number) => (r * 180) / Math.PI

/** Qibla bearing in degrees from North, from a lat/lon. */
export function qiblaBearing(lat: number, lon: number): number {
  const dLon = toRad(KAABA.lon - lon)
  const y = Math.sin(dLon) * Math.cos(toRad(KAABA.lat))
  const x =
    Math.cos(toRad(lat)) * Math.sin(toRad(KAABA.lat)) -
    Math.sin(toRad(lat)) * Math.cos(toRad(KAABA.lat)) * Math.cos(dLon)
  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

/** Great-circle distance to the Kaaba in km. */
export function qiblaDistanceKm(lat: number, lon: number): number {
  const dLat = toRad(KAABA.lat - lat)
  const dLon = toRad(KAABA.lon - lon)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat)) * Math.cos(toRad(KAABA.lat)) * Math.sin(dLon / 2) ** 2
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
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
