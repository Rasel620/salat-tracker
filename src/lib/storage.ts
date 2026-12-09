import type { DayLog, JamaatTimes, LocationSetting, MosqueProfile, PrayerKey, PrayerStatus, PrayerTimes } from './types'
import { DEFAULT_JAMAAT_TIMES, PRAYERS, ZIKIRS } from './types'
import { HIJRI_MONTHS_BN, hijriParts } from './islamicDates'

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

/** পুরনো বিল্ডের লগে কোনো ঘর না থাকলে (যেমন `amol`) ডিফল্ট দিয়ে
 *  পূরণ করে নিই — নইলে পুরনো ডেটা খুললেই ট্যাব সাদা হয়ে যেত। */
function healDay(date: string, log: DayLog): DayLog {
  const base = emptyDay(date)
  return {
    ...base,
    ...log,
    date,
    prayers: { ...base.prayers, ...(log.prayers ?? {}) },
    amol: { ...(log.amol ?? {}) },
    zikir: clampZikir(log.zikir ?? {}),
  }
}

export function getDay(date: string): DayLog {
  const all = read<Record<string, DayLog>>('days', {})
  const log = all[date]
  return log ? healDay(date, log) : emptyDay(date)
}

export function saveDay(log: DayLog): void {
  const all = read<Record<string, DayLog>>('days', {})
  all[log.date] = healDay(log.date, log)
  write('days', all)
}

export function getAllDays(): Record<string, DayLog> {
  const all = read<Record<string, DayLog>>('days', {})
  const out: Record<string, DayLog> = {}
  for (const [date, log] of Object.entries(all)) {
    out[date] = healDay(date, log)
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

/* ---------------- Prayer-times cache ----------------
 * First launch used to show bare dashes on a dark background for several
 * seconds while the Aladhan fetch ran — on a slow connection that looks
 * like a black, empty screen. So the last fetched times are cached per
 * location and rendered immediately on launch; the fresh fetch then
 * replaces them within seconds. Times drift ~1 min/day, so a cache up
 * to 7 days old is still a good first paint. */

export function locationKey(loc: LocationSetting): string {
  if (loc.kind === 'gps' && loc.latitude != null && loc.longitude != null) {
    return `gps:${loc.latitude.toFixed(2)},${loc.longitude.toFixed(2)}`
  }
  return `city:${loc.city ?? 'Dhaka'},${loc.country ?? 'Bangladesh'}`
}

export interface CachedTimes {
  locKey: string
  date: string
  savedAt: number
  times: PrayerTimes
}

function validPrayerTimes(raw: unknown): PrayerTimes | null {
  if (!raw || typeof raw !== 'object') return null
  const t = raw as Record<string, unknown>
  const keys = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha', 'imsak']
  for (const k of keys) {
    if (typeof t[k] !== 'string' || !/^\d{1,2}:\d{2}$/.test(t[k])) return null
  }
  return {
    fajr: t.fajr as string,
    sunrise: t.sunrise as string,
    dhuhr: t.dhuhr as string,
    asr: t.asr as string,
    maghrib: t.maghrib as string,
    isha: t.isha as string,
    imsak: t.imsak as string,
    hijriMonth: typeof t.hijriMonth === 'number' ? t.hijriMonth : 0,
    hijriDay: typeof t.hijriDay === 'number' ? t.hijriDay : 0,
    hijri: typeof t.hijri === 'string' ? t.hijri : '',
    date: typeof t.date === 'string' ? t.date : '',
  }
}

export function getCachedTimes(locKey: string): CachedTimes | null {
  const stored = read<CachedTimes | null>('times-cache', null)
  if (!stored || stored.locKey !== locKey) return null
  if (typeof stored.savedAt !== 'number' || Date.now() - stored.savedAt > 7 * 24 * 3600 * 1000) return null
  const times = validPrayerTimes(stored.times)
  if (!times) return null
  // ক্যাশ আজকের না হলে (কয়েক দিনের পুরনো) নামাজের সময়টুকু তবু প্রথম
  // দেখায় কাজে লাগে, কিন্তু হিজরি তারিখটা পুরনো হতো — তাই আজকের
  // হিজরি তারিখটা ডিভাইসের ক্যালেন্ডার থেকেই হিসাব করে বসিয়ে নিই,
  // নতুন fetch আসা পর্যন্ত। সময়ের ক্যাশ-ফার্স্ট আচরণ বদলায় না।
  if (typeof stored.date !== 'string' || stored.date !== dateKey()) {
    const hp = hijriParts(new Date())
    if (hp) {
      times.hijriMonth = hp.month
      times.hijriDay = hp.day
      times.hijri = `${hp.day} ${HIJRI_MONTHS_BN[hp.month - 1]} ${hp.year} হিজরি`
    }
  }
  return { locKey: stored.locKey, date: typeof stored.date === 'string' ? stored.date : '', savedAt: stored.savedAt, times }
}

export function saveCachedTimes(locKey: string, times: PrayerTimes): void {
  write('times-cache', { locKey, date: dateKey(), savedAt: Date.now(), times })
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

/* ---------------- Mosque profiles ----------------
 * Jamaat times now live in named profiles. The pre-profiles single
 * 'jamaat' key is migrated into a default "আমার মসজিদ" profile on first
 * read so no saved time is ever lost. */

export interface ProfilesState {
  list: MosqueProfile[]
  activeId: string
}

function validTimes(raw: unknown): JamaatTimes {
  const t = (raw ?? {}) as Partial<JamaatTimes>
  const out = { ...DEFAULT_JAMAAT_TIMES }
  for (const p of PRAYERS) {
    const v = t[p.key]
    if (typeof v === 'string' && (v === '' ? p.key === 'maghrib' : /^\d{1,2}:\d{2}$/.test(v))) {
      out[p.key] = v
    }
  }
  return out
}

export function getProfilesState(): ProfilesState {
  const stored = read<ProfilesState | null>('mosque-profiles', null)
  if (stored && Array.isArray(stored.list) && stored.list.length > 0) {
    const list: MosqueProfile[] = stored.list
      .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
      .map((p) => ({ id: p.id, name: p.name, times: validTimes(p.times) }))
    if (list.length > 0) {
      const activeId = list.some((p) => p.id === stored.activeId) ? stored.activeId : list[0].id
      return { list, activeId }
    }
  }
  // First run of the profiles feature: migrate the legacy single jamaat set.
  const migrated: ProfilesState = {
    list: [{ id: 'mosque-default', name: 'আমার মসজিদ', times: getJamaatTimes() }],
    activeId: 'mosque-default',
  }
  write('mosque-profiles', migrated)
  return migrated
}

export function saveProfilesState(state: ProfilesState): void {
  write('mosque-profiles', state)
  // Keep the legacy key in sync with the active profile so any older code
  // path (and older backups) still see the current jamaat times.
  const active = state.list.find((p) => p.id === state.activeId)
  if (active) write('jamaat', active.times)
}

export function activeProfile(state: ProfilesState): MosqueProfile {
  return state.list.find((p) => p.id === state.activeId) ?? state.list[0]
}

/* ---------------- Reminders ---------------- */

export interface ReminderSettings {
  enabled: boolean
  /** Minutes before waqt start for the waqt reminder. */
  waqtBefore: number
  /** Minutes before jamaat for the jamaat reminder. */
  jamaatBefore: number
  perPrayer: Record<PrayerKey, boolean>
}

export const DEFAULT_REMINDERS: ReminderSettings = {
  enabled: false,
  waqtBefore: 10,
  jamaatBefore: 5,
  perPrayer: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
}

export function getReminderSettings(): ReminderSettings {
  const stored = read<Partial<ReminderSettings>>('reminders', {})
  return {
    enabled: stored.enabled === true,
    waqtBefore: [5, 10, 15, 20, 30].includes(stored.waqtBefore as number) ? (stored.waqtBefore as number) : 10,
    jamaatBefore: [5, 10, 15, 20, 30].includes(stored.jamaatBefore as number) ? (stored.jamaatBefore as number) : 5,
    perPrayer: { ...DEFAULT_REMINDERS.perPrayer, ...(stored.perPrayer ?? {}) },
  }
}

export function saveReminderSettings(s: ReminderSettings): void {
  write('reminders', s)
}

/* ---------------- Qaza tracker ---------------- */

export interface QazaState {
  /** Total qaza owed per prayer (user-entered / accepted from suggestion). */
  owed: Record<PrayerKey, number>
  /** Qaza already made up per prayer. Remaining = max(0, owed - done). */
  done: Record<PrayerKey, number>
  /** Plan: how many qaza (waqt) the user makes up per day. */
  dailyTarget: number
}

const zeroPrayers = (): Record<PrayerKey, number> => ({ fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 })

function validCounts(raw: unknown): Record<PrayerKey, number> {
  const out = zeroPrayers()
  if (raw && typeof raw === 'object') {
    for (const p of PRAYERS) {
      const v = Number((raw as Record<string, unknown>)[p.key])
      if (Number.isFinite(v) && v > 0) out[p.key] = Math.floor(v)
    }
  }
  return out
}

export function getQaza(): QazaState {
  const stored = read<Partial<QazaState>>('qaza', {})
  const target = Number(stored.dailyTarget)
  return {
    owed: validCounts(stored.owed),
    done: validCounts(stored.done),
    dailyTarget: Number.isFinite(target) && target >= 1 && target <= 50 ? Math.floor(target) : 5,
  }
}

export function saveQaza(q: QazaState): void {
  write('qaza', q)
}

export function qazaRemaining(q: QazaState): Record<PrayerKey, number> {
  const out = zeroPrayers()
  for (const p of PRAYERS) out[p.key] = Math.max(0, q.owed[p.key] - q.done[p.key])
  return out
}

/* ---------------- Ramadan ---------------- */

export interface RamadanState {
  /** dateKey → fasted that day. */
  fasting: Record<string, boolean>
  /** dateKey → tarabi rakat prayed that night. */
  tarabi: Record<string, number>
}

export function getRamadan(): RamadanState {
  const stored = read<Partial<RamadanState>>('ramadan', {})
  const fasting: Record<string, boolean> = {}
  if (stored.fasting && typeof stored.fasting === 'object') {
    for (const [k, v] of Object.entries(stored.fasting)) if (v === true) fasting[k] = true
  }
  const tarabi: Record<string, number> = {}
  if (stored.tarabi && typeof stored.tarabi === 'object') {
    for (const [k, v] of Object.entries(stored.tarabi)) {
      const n = Number(v)
      if (Number.isFinite(n) && n > 0) tarabi[k] = Math.min(20, Math.floor(n))
    }
  }
  return { fasting, tarabi }
}

export function saveRamadan(r: RamadanState): void {
  write('ramadan', r)
}

/* ---------------- Friday ---------------- */

export interface FridayState {
  /** Friday dateKey → checked checklist item ids. */
  checks: Record<string, string[]>
  /** Friday dateKey → durood count (capped at target in the UI/storage). */
  durood: Record<string, number>
}

export const DUROOD_TARGET = 100

export function getFriday(): FridayState {
  const stored = read<Partial<FridayState>>('friday', {})
  const checks: Record<string, string[]> = {}
  if (stored.checks && typeof stored.checks === 'object') {
    for (const [k, v] of Object.entries(stored.checks)) {
      if (Array.isArray(v)) checks[k] = v.filter((x): x is string => typeof x === 'string')
    }
  }
  const durood: Record<string, number> = {}
  if (stored.durood && typeof stored.durood === 'object') {
    for (const [k, v] of Object.entries(stored.durood)) {
      const n = Number(v)
      if (Number.isFinite(n) && n > 0) durood[k] = Math.min(DUROOD_TARGET, Math.floor(n))
    }
  }
  return { checks, durood }
}

export function saveFriday(f: FridayState): void {
  write('friday', f)
}

/* ---------------- Backup / restore ---------------- */

/** Every app key in localStorage, prefix stripped, JSON-parsed. */
export function exportAllData(): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key || !key.startsWith(PREFIX)) continue
      const raw = localStorage.getItem(key)
      if (raw == null) continue
      try {
        out[key.slice(PREFIX.length)] = JSON.parse(raw)
      } catch {
        out[key.slice(PREFIX.length)] = raw
      }
    }
  } catch {
    // storage unavailable — return whatever was collected
  }
  return out
}

/**
 * Validate + apply a backup produced by exportAllData. Requires the core
 * 'days' log so a random JSON file can never wipe the user's history;
 * replaces all app keys with the file's keys. Returns false when invalid.
 * New data is written FIRST and the old keys that the backup does not
 * contain are deleted only after every write succeeds — a storage
 * failure mid-write must never leave the user with nothing.
 */
export function importAllData(data: unknown): boolean {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false
  const entries = Object.entries(data as Record<string, unknown>).filter(([k]) =>
    /^[a-z0-9-]+$/.test(k),
  )
  if (entries.length < 2) return false
  if (!(data as Record<string, unknown>).days || typeof (data as Record<string, unknown>).days !== 'object') {
    return false
  }
  const existing: string[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(PREFIX)) existing.push(key)
    }
    for (const [k, v] of entries) {
      localStorage.setItem(PREFIX + k, typeof v === 'string' ? v : JSON.stringify(v))
    }
  } catch {
    // A write failed — old data is still in place, nothing was deleted.
    return false
  }
  const keep = new Set(entries.map(([k]) => PREFIX + k))
  try {
    for (const key of existing) {
      if (!keep.has(key)) localStorage.removeItem(key)
    }
  } catch {
    // Cleanup failure is non-fatal — the new data is already in place.
  }
  return true
}

export function getLastBackup(): string {
  return read<string>('last-backup', '')
}
export function saveLastBackup(iso: string): void {
  write('last-backup', iso)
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
