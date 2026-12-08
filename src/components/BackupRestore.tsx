// Backup & restore card — used by the Settings page AND the standalone
// Backup page (drawer → সেটিংস ও ডেটা → ব্যাকআপ ও রিস্টোর), so the two
// stay identical.
import { useRef, useState } from 'react'
import {
  banglaDate,
  exportAllData,
  getLastBackup,
  importAllData,
  saveLastBackup,
} from '../lib/storage'
import Icon from './Icon'

export default function BackupRestore() {
  const [backupMsg, setBackupMsg] = useState('')
  const [lastBackup, setLastBackup] = useState(() => getLastBackup())
  const fileRef = useRef<HTMLInputElement>(null)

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
  )
}
