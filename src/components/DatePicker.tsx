import { useState } from 'react'
import { dateKey, toBanglaDigits } from '../lib/storage'
import Icon from './Icon'

interface Props {
  /** Currently viewed date, YYYY-MM-DD. */
  viewDate: string
  onPick: (date: string) => void
  onClose: () => void
}

const MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
]
/** সপ্তাহ শুরু শনিবার (বাংলাদেশের রীতি) */
const WEEKDAYS = ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র']

const bn = (n: number) => toBanglaDigits(String(n))

/**
 * তারিখ বাছাই — month calendar sheet (Rasel, 2026-12-12). Tapping the
 * hero date opens this; picking a day shows that date's five waqt
 * toggles so its prayer status can be changed.
 */
export default function DatePicker({ viewDate, onPick, onClose }: Props) {
  const [vy, vm] = viewDate.split('-').map(Number)
  const [month, setMonth] = useState({ y: vy, m: vm - 1 }) // m: 0-11
  const today = dateKey()

  const first = new Date(month.y, month.m, 1)
  const daysInMonth = new Date(month.y, month.m + 1, 0).getDate()
  // শনি → ০, রবি → ১ … শুক্র → ৬
  const leadBlanks = (first.getDay() + 1) % 7

  const move = (delta: number) => {
    const d = new Date(month.y, month.m + delta, 1)
    setMonth({ y: d.getFullYear(), m: d.getMonth() })
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label="তারিখ বাছুন" onClick={(e) => e.stopPropagation()}>
        <div className="datepicker-head">
          <button type="button" className="datepicker-nav" onClick={() => move(-1)} aria-label="আগের মাস">
            <Icon name="arrow-left" size={20} />
          </button>
          <h2>{MONTHS[month.m]} {bn(month.y)}</h2>
          <button type="button" className="datepicker-nav" onClick={() => move(1)} aria-label="পরের মাস">
            <Icon name="arrow-right" size={20} />
          </button>
        </div>
        <div className="datepicker-grid" role="grid" aria-label={`${MONTHS[month.m]} ${bn(month.y)}`}>
          {WEEKDAYS.map((w) => (
            <span key={w} className="datepicker-weekday" aria-hidden="true">{w}</span>
          ))}
          {Array.from({ length: leadBlanks }, (_, i) => (
            <span key={`blank-${i}`} aria-hidden="true" />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
            const key = dateKey(new Date(month.y, month.m, day))
            const isToday = key === today
            const isSelected = key === viewDate
            return (
              <button
                key={key}
                type="button"
                className={`datepicker-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                aria-label={`${bn(day)} ${MONTHS[month.m]}${isToday ? ', আজ' : ''}`}
                aria-pressed={isSelected}
                onClick={() => onPick(key)}
              >
                {bn(day)}
              </button>
            )
          })}
        </div>
        <div className="datepicker-actions">
          <button type="button" className="btn-primary" onClick={() => onPick(today)}>আজকের দিনে যান</button>
          <button type="button" className="btn-ghost" onClick={onClose}>বন্ধ করুন</button>
        </div>
      </div>
    </div>
  )
}
