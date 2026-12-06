import { useEffect, useRef } from 'react'
import { Capacitor } from '@capacitor/core'
import type { PrayerKey, PrayerTimes } from './types'
import { PRAYERS } from './types'
import { addMinutes, toMinutes } from './prayerApi'
import { formatTime12, toBanglaDigits, type ReminderSettings } from './storage'

/**
 * Reminder engine.
 *
 * Web (and web fallback): a 20-second interval checks today's reminder
 * moments while the app is open and fires a Web Notification for any that
 * just passed. Native (Capacitor): the same moments are handed to
 * @capacitor/local-notifications so they fire even when the app is
 * closed — the plugin is loaded dynamically and only on native, so the
 * web build never depends on it. Everything is best-effort: any failure
 * is swallowed and the app keeps working.
 */

export interface ReminderEvent {
  /** Stable id within a day, e.g. "2026-12-06-waqt-fajr". */
  id: string
  prayer: PrayerKey
  kind: 'waqt' | 'jamaat'
  /** Minutes from midnight when the reminder should fire. */
  atMins: number
  title: string
  body: string
}

export function buildReminderEvents(
  dateStr: string,
  times: PrayerTimes,
  jamaat: Record<PrayerKey, string>,
  settings: ReminderSettings,
): ReminderEvent[] {
  const events: ReminderEvent[] = []
  for (const p of PRAYERS) {
    if (!settings.perPrayer[p.key]) continue
    const waqtAt = addMinutes(times[p.key], -settings.waqtBefore)
    events.push({
      id: `${dateStr}-waqt-${p.key}`,
      prayer: p.key,
      kind: 'waqt',
      atMins: toMinutes(waqtAt),
      title: `⏰ ${p.bn} নামাজের রিমাইন্ডার`,
      body: `${p.bn} ওয়াক্ত শুরু হতে ${toBanglaDigits(String(settings.waqtBefore))} মিনিট বাকি — ওয়াক্ত শুরু ${formatTime12(times[p.key])}।`,
    })
    const jamaatAt = addMinutes(jamaat[p.key], -settings.jamaatBefore)
    events.push({
      id: `${dateStr}-jamaat-${p.key}`,
      prayer: p.key,
      kind: 'jamaat',
      atMins: toMinutes(jamaatAt),
      title: `🕌 ${p.bn} জামাতের রিমাইন্ডার`,
      body: `${p.bn} জামাত শুরু হতে ${toBanglaDigits(String(settings.jamaatBefore))} মিনিট বাকি — জামাত ${formatTime12(jamaat[p.key])}। মসজিদের দিকে রওনা হওয়ার সময় হয়েছে।`,
    })
  }
  return events
}

export function notificationSupport(): 'granted' | 'denied' | 'default' | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return Notification.permission
}

export async function requestNotificationPermission(): Promise<'granted' | 'denied' | 'default' | 'unsupported'> {
  // Native: ask the local-notifications plugin instead.
  if (Capacitor.isNativePlatform()) {
    try {
      const mod = await import('@capacitor/local-notifications')
      const res = await mod.LocalNotifications.requestPermissions()
      return res.display === 'granted' ? 'granted' : 'denied'
    } catch {
      return 'unsupported'
    }
  }
  if (notificationSupport() === 'unsupported') return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return 'unsupported'
  }
}

function fireWebNotification(title: string, body: string): boolean {
  try {
    if (notificationSupport() !== 'granted') return false
    new Notification(title, { body, icon: undefined })
    return true
  } catch {
    return false
  }
}

/** Test button: fires one notification right now. Returns false when the
 *  permission is missing so the UI can explain. */
export async function sendTestNotification(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      const mod = await import('@capacitor/local-notifications')
      const perm = await mod.LocalNotifications.checkPermissions()
      if (perm.display !== 'granted') return false
      await mod.LocalNotifications.schedule({
        notifications: [
          { id: 999001, title: '🔔 টেস্ট রিমাইন্ডার', body: 'আলহামদুলিল্লাহ! রিমাইন্ডার ঠিকমতো কাজ করছে।', schedule: { at: new Date(Date.now() + 1500) } },
        ],
      })
      return true
    } catch {
      return false
    }
  }
  return fireWebNotification('🔔 টেস্ট রিমাইন্ডার', 'আলহামদুলিল্লাহ! রিমাইন্ডার ঠিকমতো কাজ করছে।')
}

/** Native only: (re)schedule today's remaining reminders with the
 *  local-notifications plugin. Ids live in the 1000–1099 range so a
 *  reschedule can cancel exactly our own pending notifications. */
async function syncNativeSchedule(events: ReminderEvent[], dateStr: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  try {
    const mod = await import('@capacitor/local-notifications')
    const perm = await mod.LocalNotifications.checkPermissions()
    if (perm.display !== 'granted') return
    const pending = await mod.LocalNotifications.getPending()
    const ours = pending.notifications.filter((n) => n.id >= 1000 && n.id <= 1099)
    if (ours.length > 0) {
      await mod.LocalNotifications.cancel({ notifications: ours.map((n) => ({ id: n.id })) })
    }
    const now = new Date()
    const midnight = new Date(now)
    midnight.setHours(0, 0, 0, 0)
    const future = events
      .map((e, i) => ({ e, at: new Date(midnight.getTime() + e.atMins * 60000), id: 1000 + i }))
      .filter((x) => x.at.getTime() > now.getTime() + 30000)
    if (future.length > 0) {
      await mod.LocalNotifications.schedule({
        notifications: future.map((x) => ({ id: x.id, title: x.e.title, body: x.e.body, schedule: { at: x.at } })),
      })
    }
    void dateStr
  } catch {
    // Plugin missing / permission race — web path still covers app-open use.
  }
}

/**
 * Wire reminders for today. Recomputes whenever times, jamaat or the
 * settings change (and at midnight via the day string in event ids).
 */
export function useReminders(
  times: PrayerTimes | null,
  jamaat: Record<PrayerKey, string> | null,
  settings: ReminderSettings,
  dateStr: string,
): void {
  const firedRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    if (!settings.enabled || !times || !jamaat) return
    const events = buildReminderEvents(dateStr, times, jamaat, settings)
    void syncNativeSchedule(events, dateStr)
    if (Capacitor.isNativePlatform()) return // native schedule covers it

    const check = () => {
      const now = new Date()
      const nowMins = now.getHours() * 60 + now.getMinutes()
      const nowSec = nowMins * 60 + now.getSeconds()
      for (const e of events) {
        if (firedRef.current.has(e.id)) continue
        const atSec = e.atMins * 60
        // Fire if the moment passed within the last 90 seconds (the
        // interval ticks every 20s; a slightly wider window means a
        // backgrounded-then-foregrounded tab still catches it once).
        if (atSec <= nowSec && nowSec - atSec < 90) {
          firedRef.current.add(e.id)
          fireWebNotification(e.title, e.body)
        } else if (atSec <= nowSec) {
          firedRef.current.add(e.id) // long past — never fire late spam
        }
      }
    }
    check()
    const id = window.setInterval(check, 20000)
    return () => window.clearInterval(id)
  }, [times, jamaat, settings, dateStr])
}
