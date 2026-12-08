// Reminder settings card — used by the Settings page AND the standalone
// Reminders page (drawer → প্রতিদিন → রিমাইন্ডার), so the two stay identical.
import { useState } from 'react'
import { PRAYERS } from '../lib/types'
import {
  notificationSupport,
  requestNotificationPermission,
  sendTestNotification,
} from '../lib/reminders'
import { toBanglaDigits, type ReminderSettings } from '../lib/storage'
import Icon from './Icon'

const MINUTE_OPTIONS = [5, 10, 15, 20, 30]

interface Props {
  reminders: ReminderSettings
  onChangeReminders: (s: ReminderSettings) => void
}

export default function ReminderSettings({ reminders, onChangeReminders }: Props) {
  const [perm, setPerm] = useState(notificationSupport())
  const [testMsg, setTestMsg] = useState('')

  const askPermission = async () => {
    const res = await requestNotificationPermission()
    setPerm(res)
    if (res === 'granted' && !reminders.enabled) {
      onChangeReminders({ ...reminders, enabled: true })
    }
  }

  const runTest = async () => {
    const ok = await sendTestNotification()
    setTestMsg(
      ok
        ? 'টেস্ট নোটিফিকেশন পাঠানো হয়েছে — নোটিফিকেশন বার-এ দেখুন'
        : 'নোটিফিকেশন পাঠানো যায়নি — আগে অনুমতি দিন, তারপর আবার চেষ্টা করুন',
    )
  }

  return (
    <section className="card">
      <h2 className="h2-icon"><Icon name="bell" size={20} /> রিমাইন্ডার</h2>
      <p className="muted">
        ওয়াক্ত শুরু হওয়ার আগে এবং জামাতের আগে নোটিফিকেশন পাবেন। ওয়েব সংস্করণে
        রিমাইন্ডার তখনই আসে যখন অ্যাপ/ট্যাব খোলা থাকে; Android অ্যাপে অ্যাপ বন্ধ
        থাকলেও নোটিফিকেশন আসবে।
      </p>

      {perm === 'unsupported' ? (
        <p className="error">এই ব্রাউজারে নোটিফিকেশন সমর্থিত নয়।</p>
      ) : perm !== 'granted' ? (
        <>
          <p className="gentle" style={{ marginTop: 0 }}>
            রিমাইন্ডার চালু করতে প্রথমে নোটিফিকেশনের অনুমতি লাগবে — অনুমতি ছাড়া
            কোনো নোটিফিকেশন পাঠানো সম্ভব নয়।
          </p>
          <button type="button" className="btn-primary" onClick={askPermission}>
            নোটিফিকেশনের অনুমতি দিন
          </button>
          {perm === 'denied' && (
            <p className="error">
              অনুমতি বাতিল করা আছে — ব্রাউজারের site settings থেকে এই সাইটের
              Notification চালু করে আবার চেষ্টা করুন।
            </p>
          )}
        </>
      ) : (
        <p className="gentle" style={{ marginTop: 0 }}>নোটিফিকেশনের অনুমতি দেওয়া আছে</p>
      )}

      <label className="amol-item" style={{ marginTop: 12 }}>
        <input
          type="checkbox"
          checked={reminders.enabled}
          disabled={perm !== 'granted'}
          onChange={(e) => onChangeReminders({ ...reminders, enabled: e.target.checked })}
        />
        <span>
          রিমাইন্ডার চালু
          <span className="setting-sub">
            {reminders.enabled ? 'চালু আছে — নিচে সময় বেছে নিন' : 'বন্ধ আছে — চালু করতে ট্যাপ করুন'}
          </span>
        </span>
      </label>

      <div className="field-row">
        <label className="field">
          ওয়াক্তের কত মিনিট আগে
          <select
            value={reminders.waqtBefore}
            disabled={!reminders.enabled}
            onChange={(e) => onChangeReminders({ ...reminders, waqtBefore: Number(e.target.value) })}
          >
            {MINUTE_OPTIONS.map((m) => (
              <option key={m} value={m}>{toBanglaDigits(String(m))} মিনিট আগে</option>
            ))}
          </select>
        </label>
        <label className="field">
          জামাতের কত মিনিট আগে
          <select
            value={reminders.jamaatBefore}
            disabled={!reminders.enabled}
            onChange={(e) => onChangeReminders({ ...reminders, jamaatBefore: Number(e.target.value) })}
          >
            {MINUTE_OPTIONS.map((m) => (
              <option key={m} value={m}>{toBanglaDigits(String(m))} মিনিট আগে</option>
            ))}
          </select>
        </label>
      </div>

      <h3>কোন নামাজে রিমাইন্ডার চান</h3>
      <div className="chip-row">
        {PRAYERS.map((p) => (
          <button
            key={p.key}
            type="button"
            className={`cat-chip ${reminders.perPrayer[p.key] ? 'active' : ''}`}
            aria-pressed={reminders.perPrayer[p.key]}
            disabled={!reminders.enabled}
            onClick={() =>
              onChangeReminders({
                ...reminders,
                perPrayer: { ...reminders.perPrayer, [p.key]: !reminders.perPrayer[p.key] },
              })
            }
          >
            {reminders.perPrayer[p.key] ? <Icon name="check" size={14} /> : ''}{p.bn}
          </button>
        ))}
      </div>

      <button type="button" className="btn-ghost" onClick={runTest}>
        <Icon name="bell" size={16} /> টেস্ট নোটিফিকেশন পাঠান
      </button>
      {testMsg && <p className="gentle">{testMsg}</p>}
    </section>
  )
}
