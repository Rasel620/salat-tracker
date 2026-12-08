import { useMemo, useState } from 'react'
import { HIJRI_MONTHS_BN, IMPORTANT_DATES, hijriParts } from '../lib/islamicDates'
import type { ImportantDate } from '../lib/islamicDates'
import { toBanglaDigits } from '../lib/storage'
import Icon from '../components/Icon'

const bn = (n: number | string) => toBanglaDigits(String(n))

/** সপ্তাহ শুরু শনিবার (বাংলাদেশের রীতি) */
const WEEKDAYS = ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র']

function addDays(d: Date, n: number): Date {
  const c = new Date(d)
  c.setDate(c.getDate() + n)
  return c
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

interface HijriCell {
  greg: Date
  hijriDay: number
}

interface HijriMonthView {
  days: HijriCell[]
  month: number
  year: number
}

/**
 * অ্যাংকর তারিখ যে হিজরি মাসে পড়ে, সেই মাসের সব দিন বের করে।
 * পেছনে হেঁটে মাসের ১ তারিখ খুঁজে, তারপর সামনে হেঁটে মাস শেষ হওয়া
 * পর্যন্ত দিনগুলো জমা করে — দুটো লুপই সর্বোচ্চ ৩২ দিনে বাঁধা।
 */
function hijriMonthDays(anchor: Date): HijriMonthView | null {
  const cur = hijriParts(anchor)
  if (!cur) return null
  let first = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate())
  for (let i = 0; i < 32; i++) {
    const prev = addDays(first, -1)
    const p = hijriParts(prev)
    if (!p || p.month !== cur.month || p.year !== cur.year) break
    first = prev
  }
  const days: HijriCell[] = []
  let d = first
  for (let i = 0; i < 32; i++) {
    const p = hijriParts(d)
    if (!p || p.month !== cur.month || p.year !== cur.year) break
    days.push({ greg: new Date(d), hijriDay: p.day })
    d = addDays(d, 1)
  }
  return { days, month: cur.month, year: cur.year }
}

const SORTED_DATES: ImportantDate[] = [...IMPORTANT_DATES].sort(
  (a, b) => a.hijriMonth - b.hijriMonth || a.hijriDay - b.hijriDay,
)

/**
 * হিজরি ক্যালেন্ডার — বর্তমান হিজরি মাসের গ্রিড (প্রতি ঘরে হিজরি দিন ও
 * নিচে গ্রেগরিয়ান তারিখ), আগের/পরের মাসে যাওয়ার বোতাম, আর নিচে
 * গুরুত্বপূর্ণ দিনগুলোর তালিকা। চাঁদ দেখার ওপর নির্ভর করে হিজরি তারিখ
 * এক দিন এদিক-ওদিক হতে পারে।
 */
export default function HijriCalendarPage() {
  const [anchor, setAnchor] = useState(() => new Date())
  const today = useMemo(() => new Date(), [])
  const todayHijri = useMemo(() => hijriParts(today), [today])
  const supported = todayHijri !== null

  const view = useMemo(() => hijriMonthDays(anchor), [anchor])

  const go = (delta: number) => {
    if (!view || view.days.length === 0) return
    if (delta < 0) setAnchor(addDays(view.days[0].greg, -1))
    else setAnchor(addDays(view.days[view.days.length - 1].greg, 1))
  }

  /** পরের গুরুত্বপূর্ণ দিন (আনুমানিক) — আজকের হিজরি তারিখের সঙ্গে তুলনা করে */
  const nextIdx = useMemo(() => {
    if (!todayHijri) return -1
    const idx = SORTED_DATES.findIndex(
      (d) =>
        d.hijriMonth > todayHijri.month ||
        (d.hijriMonth === todayHijri.month && d.hijriDay >= todayHijri.day),
    )
    return idx === -1 ? 0 : idx // বছরের শেষে থাকলে আগামী বছরের প্রথমটি
  }, [todayHijri])

  const firstWeekdayOffset = view && view.days.length > 0
    ? (view.days[0].greg.getDay() + 1) % 7 // শনি → ০, রবি → ১ … শুক্র → ৬
    : 0
  const cells: (HijriCell | null)[] = view
    ? [...Array<null>(firstWeekdayOffset).fill(null), ...view.days]
    : []
  const rows: (HijriCell | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7))

  const gregShort = (d: Date) =>
    d.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short' })

  return (
    <div className="page-stack">
      <section className="card">
        <h2><Icon name="calendar" size={20} /> হিজরি ক্যালেন্ডার</h2>
        {supported && todayHijri ? (
          <p className="gentle">
            আজ: {bn(todayHijri.day)} {HIJRI_MONTHS_BN[todayHijri.month - 1]}{' '}
            {bn(todayHijri.year)} হিজরি
          </p>
        ) : (
          <p className="gentle">
            আপনার ডিভাইসে হিজরি তারিখের হিসাব পাওয়া যায়নি, তাই মাসের
            গ্রিড দেখানো যাচ্ছে না। নিচের গুরুত্বপূর্ণ দিনের তালিকাটি তবু
            দেখতে পারবেন।
          </p>
        )}

        {supported && view && (
          <>
            <div className="month-nav">
              <button type="button" className="btn-mini month-btn" onClick={() => go(-1)} aria-label="আগের হিজরি মাস">
                ‹ আগের মাস
              </button>
              <span className="month-label">
                {HIJRI_MONTHS_BN[view.month - 1]} {bn(view.year)} হিজরি
              </span>
              <button type="button" className="btn-mini month-btn" onClick={() => go(1)} aria-label="পরের হিজরি মাস">
                পরের মাস ›
              </button>
            </div>
            <div className="cal-wrap">
              <table className="cal-table">
                <thead>
                  <tr>
                    {WEEKDAYS.map((w) => (
                      <th key={w}>{w}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => {
                        if (!cell) return <td key={ci} />
                        const isToday = sameDay(cell.greg, today)
                        return (
                          <td
                            key={ci}
                            className="cal-date"
                            style={{
                              height: 52,
                              background: isToday ? 'var(--accent-soft)' : undefined,
                              borderRadius: isToday ? 8 : undefined,
                            }}
                          >
                            {bn(cell.hijriDay)}
                            <small>{gregShort(cell.greg)}</small>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" className="btn-ghost" onClick={() => setAnchor(new Date())}>
              আজকের মাসে ফিরুন
            </button>
            <p className="muted">
              চাঁদ দেখার ওপর নির্ভর করে হিজরি তারিখ এক দিন এদিক-ওদিক হতে পারে।
            </p>
          </>
        )}
      </section>

      <section className="card">
        <h2><Icon name="moon" size={20} /> গুরুত্বপূর্ণ দিন</h2>
        {SORTED_DATES.map((d, i) => (
          <div
            key={`${d.hijriMonth}-${d.hijriDay}`}
            style={{ padding: '10px 0', borderBottom: i < SORTED_DATES.length - 1 ? '1px solid var(--border)' : 'none' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong>
                {bn(d.hijriDay)} {HIJRI_MONTHS_BN[d.hijriMonth - 1]} — {d.bn}
              </strong>
              {i === nextIdx && supported && (
                <span
                  style={{
                    background: 'var(--accent)',
                    color: 'var(--on-accent)',
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 999,
                  }}
                >
                  আসছে
                </span>
              )}
            </div>
            <p className="muted" style={{ margin: '4px 0 0' }}>{d.desc}</p>
          </div>
        ))}
        <p className="muted">
          "আসছে" চিহ্নটি আনুমানিক — চাঁদ দেখা অনুযায়ী তারিখ এক দিন বদলাতে পারে।
        </p>
      </section>
    </div>
  )
}
