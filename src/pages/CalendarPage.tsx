import { useEffect, useState } from 'react'
import type { CalendarDay, LocationSetting } from '../lib/types'
import { fetchMonthCalendar } from '../lib/prayerApi'
import { dateKey, formatTime12, toBanglaDigits } from '../lib/storage'
import Icon from '../components/Icon'

const bn = (n: number | string) => toBanglaDigits(String(n))

interface Props {
  location: LocationSetting
}

const COLUMNS: { label: string; key: keyof Pick<CalendarDay, 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'> }[] = [
  { label: 'ফজর', key: 'fajr' },
  { label: 'সূর্যোদয়', key: 'sunrise' },
  { label: 'যোহর', key: 'dhuhr' },
  { label: 'আসর', key: 'asr' },
  { label: 'মাগরিব', key: 'maghrib' },
  { label: 'ইশা', key: 'isha' },
]

/** "০৫:০৬ AM" split into main digits + small suffix so the 7-column
 *  table stays readable at 360px. */
function TimeCell({ t }: { t: string }) {
  const full = formatTime12(t)
  const [main, suffix] = full.split(' ')
  return (
    <span className="t12">
      {main}
      {suffix && <small> {suffix}</small>}
    </span>
  )
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 5000)
}

/** Render the month table to a PNG by hand on a canvas (no extra deps). */
function downloadPng(rows: CalendarDay[], title: string, subtitle: string) {
  const scale = 2
  const W = 1240
  const titleH = 120
  const headH = 56
  const rowH = 46
  const H = titleH + headH + rows.length * rowH + 30
  const canvas = document.createElement('canvas')
  canvas.width = W * scale
  canvas.height = H * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(scale, scale)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#0b4f38'
  ctx.fillRect(0, 0, W, titleH)
  ctx.fillStyle = '#ffffff'
  ctx.font = '600 40px "Noto Sans Bengali", "Hind Siliguri", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(title, W / 2, 52)
  ctx.font = '26px "Hind Siliguri", "Noto Sans Bengali", sans-serif'
  ctx.fillStyle = '#e0aa3e'
  ctx.fillText(subtitle, W / 2, 92)

  const colX = [30, 150, 330, 510, 690, 870, 1050] // তারিখ + 6 times (right-ish anchors)
  const headers = ['তারিখ', ...COLUMNS.map((c) => c.label)]
  ctx.fillStyle = '#edf0ea'
  ctx.fillRect(0, titleH, W, headH)
  ctx.fillStyle = '#07573c'
  ctx.font = '600 26px "Hind Siliguri", "Noto Sans Bengali", sans-serif'
  headers.forEach((h, i) => {
    ctx.textAlign = i === 0 ? 'left' : 'center'
    ctx.fillText(h, i === 0 ? colX[0] : colX[i], titleH + 38)
  })

  ctx.font = '25px "Noto Sans Bengali", "Hind Siliguri", sans-serif'
  rows.forEach((r, ri) => {
    const y = titleH + headH + ri * rowH
    if (ri % 2 === 1) {
      ctx.fillStyle = '#f5f6f2'
      ctx.fillRect(0, y, W, rowH)
    }
    ctx.fillStyle = '#1e2621'
    ctx.textAlign = 'left'
    ctx.fillText(bn(r.day), colX[0], y + 32)
    ctx.textAlign = 'center'
    COLUMNS.forEach((c, ci) => {
      ctx.fillText(formatTime12(r[c.key]), colX[ci + 1], y + 32)
    })
    ctx.strokeStyle = 'rgba(30, 38, 33, 0.12)'
    ctx.beginPath()
    ctx.moveTo(0, y + rowH)
    ctx.lineTo(W, y + rowH)
    ctx.stroke()
  })

  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, 'salat-calendar.png')
  }, 'image/png')
}

function downloadCsv(rows: CalendarDay[], ym: string) {
  const head = 'Date,Fajr,Sunrise,Dhuhr,Asr,Maghrib,Isha\n'
  const body = rows
    .map((r) => [r.date, r.fajr, r.sunrise, r.dhuhr, r.asr, r.maghrib, r.isha].join(','))
    .join('\n')
  downloadBlob(new Blob([head + body], { type: 'text/csv;charset=utf-8' }), `salat-calendar-${ym}.csv`)
}

export default function CalendarPage({ location }: Props) {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1) // 1–12
  const [rows, setRows] = useState<CalendarDay[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setFailed(false)
    fetchMonthCalendar(location, year, month).then((data) => {
      if (cancelled) return
      setRows(data)
      setFailed(data.length === 0)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [location, year, month])

  const shift = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1)
    setYear(d.getFullYear())
    setMonth(d.getMonth() + 1)
  }

  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString('bn-BD', {
    month: 'long',
    year: 'numeric',
  })
  const todayKey = dateKey()
  const ym = `${year}-${String(month).padStart(2, '0')}`

  return (
    <div className="page-stack">
      <section className="card">
        <h2 className="h2-icon"><Icon name="calendar" size={20} /> মাসিক সময়সূচি · {location.label}</h2>
        <div className="month-nav">
          <button type="button" className="btn-mini month-btn" onClick={() => shift(-1)} aria-label="আগের মাস">
            ‹ আগের মাস
          </button>
          <span className="month-label">{monthLabel}</span>
          <button type="button" className="btn-mini month-btn" onClick={() => shift(1)} aria-label="পরের মাস">
            পরের মাস ›
          </button>
        </div>

        {loading ? (
          <p className="muted">সময়সূচি আনছি…</p>
        ) : failed ? (
          <p className="error">সময়সূচি আনা যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।</p>
        ) : (
          <>
            <div className="cal-wrap">
              <table className="cal-table">
                <thead>
                  <tr>
                    <th>তারিখ</th>
                    {COLUMNS.map((c) => (
                      <th key={c.key}>{c.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const [dd, mm, yyyy] = r.date.split('-')
                    const isToday = `${yyyy}-${mm}-${dd}` === todayKey
                    return (
                      <tr key={r.date} className={isToday ? 'today-row' : ''}>
                        <td className="cal-date">
                          {bn(r.day)}
                          <small>{r.hijriLabel}</small>
                        </td>
                        {COLUMNS.map((c) => (
                          <td key={c.key}>
                            <TimeCell t={r[c.key]} />
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="cal-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => downloadPng(rows, `নামাজের সময়সূচি — ${monthLabel}`, `${location.label} · Karachi পদ্ধতি, হানাফি আসর`)}
              >
                <Icon name="image" size={18} /> ছবি (PNG) ডাউনলোড
              </button>
              <button type="button" className="btn-ghost" onClick={() => downloadCsv(rows, ym)}>
                CSV ডাউনলোড
              </button>
            </div>
            <p className="muted">ছবিটি পরিবার বা মসজিদের গ্রুপে share করতে পারবেন। সময় Karachi পদ্ধতি ও হানাফি আসর অনুযায়ী।</p>
          </>
        )}
      </section>
    </div>
  )
}
