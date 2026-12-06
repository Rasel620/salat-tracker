import { useRef, useState } from 'react'
import { PRAYERS } from '../lib/types'
import {
  notificationSupport,
  requestNotificationPermission,
  sendTestNotification,
} from '../lib/reminders'
import {
  banglaDate,
  exportAllData,
  getLastBackup,
  importAllData,
  saveLastBackup,
  toBanglaDigits,
  type ReminderSettings,
  type Theme,
} from '../lib/storage'
import Icon from '../components/Icon'

interface Props {
  reminders: ReminderSettings
  onChangeReminders: (s: ReminderSettings) => void
  themeLabel: string
  onToggleTheme: () => void
  theme: Theme
  onSetTheme: (t: Theme) => void
  locationLabel: string
  onPickLocation: () => void
}

const MINUTE_OPTIONS = [5, 10, 15, 20, 30]

export default function SettingsPage({
  reminders,
  onChangeReminders,
  themeLabel,
  onToggleTheme,
  theme,
  onSetTheme,
  locationLabel,
  onPickLocation,
}: Props) {
  const [perm, setPerm] = useState(notificationSupport())
  const [testMsg, setTestMsg] = useState('')
  const [backupMsg, setBackupMsg] = useState('')
  const [lastBackup, setLastBackup] = useState(() => getLastBackup())
  const fileRef = useRef<HTMLInputElement>(null)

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

  const doExport = () => {
    const data = exportAllData()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `salat-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 5000)
    const iso = new Date().toISOString()
    saveLastBackup(iso)
    setLastBackup(iso)
    setBackupMsg('ব্যাকআপ ফাইল ডাউনলোড হয়েছে — নিরাপদ জায়গায় রেখে দিন।')
  }

  const doImport = async (file: File) => {
    try {
      const text = await file.text()
      const parsed: unknown = JSON.parse(text)
      if (!importAllData(parsed)) {
        setBackupMsg('এই ফাইলটি সঠিক ব্যাকআপ নয় — আমদানি করা হয়নি, আপনার বর্তমান তথ্য অপরিবর্তিত আছে।')
        return
      }
      setBackupMsg('ব্যাকআপ আমদানি হয়েছে — অ্যাপ আবার লোড হচ্ছে…')
      window.setTimeout(() => window.location.reload(), 800)
    } catch {
      setBackupMsg('ফাইলটি পড়া যায়নি — সঠিক ব্যাকআপ ফাইল বেছে নিন।')
    }
  }

  return (
    <div className="page-stack">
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

      <section className="card">
        <h2 className="h2-icon"><Icon name="palette" size={20} /> থিম ও লোকেশন</h2>
        <div className="setting-row">
          <span>বর্তমান থিম: <strong>{themeLabel}</strong></span>
          <button type="button" className="btn-mini" onClick={onToggleTheme}>বদলান</button>
        </div>
        <div className="chip-row" role="group" aria-label="থিম বেছে নিন">
          {(['system', 'light', 'dark'] as Theme[]).map((t) => (
            <button
              key={t}
              type="button"
              className={`cat-chip ${theme === t ? 'active' : ''}`}
              aria-pressed={theme === t}
              onClick={() => onSetTheme(t)}
            >
              <Icon name={t === 'system' ? 'smartphone' : t === 'light' ? 'sun' : 'moon'} size={15} />
              {t === 'system' ? 'ফোন অনুযায়ী' : t === 'light' ? 'লাইট' : 'ডার্ক'}
            </button>
          ))}
        </div>
        <div className="setting-row" style={{ marginTop: 12 }}>
          <span>লোকেশন: <strong>{locationLabel}</strong></span>
          <button type="button" className="btn-mini" onClick={onPickLocation}>বদলান</button>
        </div>
      </section>

      <section className="card">
        <h2 className="h2-icon"><Icon name="save" size={20} /> ব্যাকআপ ও রিস্টোর</h2>
        <p className="muted">
          সব তথ্য (নামাজের হিসাব, জামাতের সময়, প্রোফাইল, কাজা, সেটিংস) একটি JSON
          ফাইলে নামিয়ে রাখুন। ফোন বদলালে বা ব্রাউজারের তথ্য মুছে গেলে ওই ফাইল
          দিয়েই সব ফিরিয়ে আনতে পারবেন।
        </p>
        {lastBackup && (
          <p className="muted">সর্বশেষ ব্যাকআপ: {banglaDate(new Date(lastBackup))}</p>
        )}
        <button type="button" className="btn-primary" onClick={doExport}>
          <Icon name="download" size={18} /> ব্যাকআপ ডাউনলোড করুন
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            if (window.confirm('ব্যাকআপ আমদানি করলে বর্তমান সব তথ্য ব্যাকআপের তথ্য দিয়ে বদলে যাবে। নিশ্চিত তো?')) {
              void doImport(f)
            }
          }}
        />
        <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>
          <Icon name="upload" size={16} /> ব্যাকআপ ফাইল থেকে রিস্টোর করুন
        </button>
        {backupMsg && <p className="gentle">{backupMsg}</p>}
      </section>

      <section className="card">
        <h2>সম্পর্কিত</h2>
        <p className="muted">
          সালাত ট্র্যাকার — দৈনন্দিন নামাজের হিসাব রাখার সহজ অ্যাপ। নামাজের সময়
          Aladhan API থেকে আসে (Karachi পদ্ধতি, হানাফি আসর — বাংলাদেশের মসজিদের
          সময়সূচির সঙ্গে মিলিয়ে)। সব ব্যক্তিগত তথ্য শুধু আপনার ডিভাইসেই থাকে,
          কোথাও পাঠানো হয় না। কোনো বিজ্ঞাপন নেই।
        </p>
      </section>
    </div>
  )
}
