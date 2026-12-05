import type { DayLog, JamaatTimes, LocationSetting, PrayerKey, PrayerStatus } from './types'
import { DEFAULT_JAMAAT_TIMES } from './types'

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

export function getDay(date: string): DayLog {
  const all = read<Record<string, DayLog>>('days', {})
  return all[date] ?? emptyDay(date)
}

export function saveDay(log: DayLog): void {
  const all = read<Record<string, DayLog>>('days', {})
  all[log.date] = log
  write('days', all)
}

export function getAllDays(): Record<string, DayLog> {
  return read<Record<string, DayLog>>('days', {})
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
