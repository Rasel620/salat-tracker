import { toBanglaDigits } from '../lib/storage'

interface Props {
  /** 24-hour "HH:MM" — internal format stays 24h everywhere. */
  value: string
  onChange: (value: string) => void
  ariaLabel?: string
  autoFocus?: boolean
  /** Optional "done" button (used by the inline card editor to close it). */
  onDone?: () => void
}

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1) // 1..12
const MINUTES = Array.from({ length: 60 }, (_, i) => i) // 0..59

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** "HH:MM" (24h) → its 12-hour parts. */
function toParts(value: string): { h12: number; minute: number; pm: boolean } {
  const m = /^(\d{1,2}):(\d{2})/.exec((value ?? '').trim())
  const h24 = m ? Number(m[1]) % 24 : 0
  const minute = m ? Number(m[2]) % 60 : 0
  return { h12: h24 % 12 === 0 ? 12 : h24 % 12, minute, pm: h24 >= 12 }
}

/** 12-hour parts → "HH:MM" (24h): 12 AM = 00, 12 PM = 12, other PM hours +12. */
function to24(h12: number, minute: number, pm: boolean): string {
  const h24 = (h12 % 12) + (pm ? 12 : 0)
  return `${pad(h24)}:${pad(minute)}`
}

/**
 * Custom 12-hour time picker — replaces the native <input type="time">,
 * whose AM/PM segment was clipped at the narrow widths the jamaat editor
 * allows ("05:17 P" with the M cut off). Hour/minute are <select>s with
 * Bangla digits and AM/PM is a two-button toggle, so every segment is
 * always fully visible; the row wraps instead of overflowing at 360px.
 */
export default function TimePicker12({ value, onChange, ariaLabel, autoFocus, onDone }: Props) {
  const { h12, minute, pm } = toParts(value)

  return (
    <span className="time-picker12" onClick={(e) => e.stopPropagation()}>
      <select
        className="tp-select"
        aria-label={ariaLabel ? `${ariaLabel} — ঘণ্টা` : 'ঘণ্টা'}
        autoFocus={autoFocus}
        value={h12}
        onChange={(e) => onChange(to24(Number(e.target.value), minute, pm))}
      >
        {HOURS.map((h) => (
          <option key={h} value={h}>{toBanglaDigits(pad(h))}</option>
        ))}
      </select>
      <span className="tp-colon" aria-hidden>:</span>
      <select
        className="tp-select"
        aria-label={ariaLabel ? `${ariaLabel} — মিনিট` : 'মিনিট'}
        value={minute}
        onChange={(e) => onChange(to24(h12, Number(e.target.value), pm))}
      >
        {MINUTES.map((min) => (
          <option key={min} value={min}>{toBanglaDigits(pad(min))}</option>
        ))}
      </select>
      <span className="tp-ampm" role="group" aria-label="AM / PM">
        <button
          type="button"
          className={`tp-ampm-btn ${!pm ? 'on' : ''}`}
          aria-pressed={!pm}
          onClick={() => { if (pm) onChange(to24(h12, minute, false)) }}
        >
          AM
        </button>
        <button
          type="button"
          className={`tp-ampm-btn ${pm ? 'on' : ''}`}
          aria-pressed={pm}
          onClick={() => { if (!pm) onChange(to24(h12, minute, true)) }}
        >
          PM
        </button>
      </span>
      {onDone && (
        <button type="button" className="tp-done" onClick={onDone}>
          ঠিক আছে
        </button>
      )}
    </span>
  )
}
