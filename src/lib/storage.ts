import type { DayLog, JamaatTimes, LocationSetting, PrayerKey, PrayerStatus } from './types'
import { DEFAULT_JAMAAT_TIMES, ZIKIRS } from './types'

const PREFIX = 'salat-tracker-'

export function dateKey(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function emptyDay(date: string): DayLog {
  return {
    date,
    prayers: { fajr: '', dhuhr: '', asr: '', maghrib: '', isha: '' },
    tahajjud: false,
    tahajjudRakat: 0,
    witr: false,
    amol: {},
    tilawatPages: 0,
    tilawatMinutes: 0,
    note: '',
    zikir: {},
  }
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // storage full / unavailable — app keeps working in memory
  }
}

/**
 * A zikir count can never exceed its target (e.g. 33 or 100): once the
 * target is reached the session is complete. Clamp every known zikir to
 * [0, target] so counts stored by older builds (which kept counting past
 * the target) are healed on read/save and every display/total agrees.
 */
export function clampZikirCount(id: string, n: number): number {
  const target = ZIKIRS.find((z) => z.id === id)?.target
  const v = Math.max(0, Math.floor(Number(n) || 0))
  return target ? Math.min(target, v) : v
}

export function clampZikir(zikir: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = { ...zikir }
  for (const z of ZIKIRS) out[z.id] = clampZikirCount(z.id, zikir[z.id] ?? 0)
  return out
}

export function getDay(date: string): DayLog {
  const all = read<Record<string, DayLog>>('days', {})
  const log = all[date] ?? emptyDay(date)
  return { ...log, zikir: clampZikir(log.zikir ?? {}) }
}

export function saveDay(log: DayLog): void {
  const all = read<Record<string, DayLog>>('days', {})
  all[log.date] = { ...log, zikir: clampZikir(log.zikir ?? {}) }
  write('days', all)
}

export function getAllDays(): Record<string, DayLog> {
  const all = read<Record<string, DayLog>>('days', {})
  const out: Record<string, DayLog> = {}
  for (const [date, log] of Object.entries(all)) {
    out[date] = { ...log, zikir: clampZikir(log.zikir ?? {}) }
  }
  return out
}

export function setPrayer(date: string, key: PrayerKey, status: PrayerStatus): DayLog {
  const log = getDay(date)
  log.prayers[key] = status
  saveDay(log)
  return log
}

export function getLocation(): LocationSetting {
  return read<LocationSetting>('location', {
    label: 'ঢাকা',
    kind: 'city',
    city: 'Dhaka',
    country: 'Bangladesh',
  })
}

/** Stored jamaat times (fixed per mosque, same every day). Merged over defaults. */
export function getJamaatTimes(): JamaatTimes {
  const stored = read<Partial<JamaatTimes>>('jamaat', {})
  return { ...DEFAULT_JAMAAT_TIMES, ...stored }
}

export function saveJamaatTimes(jamaat: JamaatTimes): void {
  write('jamaat', jamaat)
}

export function saveLocation(loc: LocationSetting): void {
  write('location', loc)
}

export type Theme = 'light' | 'dark' | 'system'
export function getTheme(): Theme {
  return read<Theme>('theme', 'system')
}
export function saveTheme(t: Theme): void {
  write('theme', t)
}

export function getBookmarks(): string[] {
  return read<string[]>('bookmarks', [])
}
export function saveBookmarks(b: string[]): void {
  write('bookmarks', b)
}

export function banglaDate(d: Date = new Date()): string {
  try {
    return d.toLocaleDateString('bn-BD', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return d.toDateString()
  }
}

export function toBanglaDigits(s: string): string {
  return s.replace(/[0-9]/g, (ch) => '০১২৩৪৫৬৭৮৯'[Number(ch)])
}

/**
 * Display-only: "HH:MM" (24h, as stored / returned by the API) → 12-hour
 * clock with Bangla digits and an AM/PM suffix, e.g. "18:33" → "০৬:৩৩ PM",
 * "05:10" → "০৫:১০ AM", "00:20" → "১২:২০ AM", "12:20" → "১২:২০ PM".
 * Internal times stay 24h everywhere — only call this when rendering.
 * Non-time strings are returned with digits converted, unchanged otherwise.
 */
export function formatTime12(t: string): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(t.trim())
  if (!m) return toBanglaDigits(t)
  const h24 = Number(m[1]) % 24
  const suffix = h24 < 12 ? 'AM' : 'PM'
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  const hh = String(h12).padStart(2, '0')
  return `${toBanglaDigits(`${hh}:${m[2]}`)} ${suffix}`
}
