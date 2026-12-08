import { useState } from 'react'
import type { PrayerTimes } from '../lib/types'
import { toMinutes } from '../lib/prayerApi'
import {
  DUROOD_TARGET,
  dateKey,
  getFriday,
  saveFriday,
  toBanglaDigits,
  type FridayState,
} from '../lib/storage'
import { tapHaptic } from '../lib/haptics'
import Icon from '../components/Icon'

const bn = (n: number) => toBanglaDigits(String(n))

export const FRIDAY_ITEMS = [
  { id: 'gosol', label: 'গোসল করা' },
  { id: 'sugondhi', label: 'সুগন্ধি (আতর) ব্যবহার করা' },
  { id: 'early', label: 'তাড়াতাড়ি মসজিদে যাওয়া' },
  { id: 'kahf', label: 'সূরা কাহফ পড়া' },
  { id: 'durood', label: 'বেশি বেশি দরুদ পড়া' },
  { id: 'dua-time', label: 'দোয়া কবুলের সময়ে (আসরের পর) দোয়া করা' },
]

interface Props {
  times: PrayerTimes | null
}

/**
 * The Friday this page is tracking: today if it's Friday; tomorrow if
 * it's Thursday (checklist prep — and after Maghrib the Kahf window has
 * already opened); otherwise the coming Friday.
 */
function targetFriday(now: Date, times: PrayerTimes | null): { key: string; isToday: boolean } {
  const dow = now.getDay() // 5 = Friday
  const d = new Date(now)
  if (dow === 5) return { key: dateKey(d), isToday: true }
  let add = (5 - dow + 7) % 7
  if (add === 0) add = 7
  d.setDate(d.getDate() + add)
  void times
  return { key: dateKey(d), isToday: false }
}

/** সূরা কাহফ পড়ার সময়: বৃহস্পতিবার সূর্যাস্ত (মাগরিব) থেকে শুক্রবার সূর্যাস্ত পর্যন্ত। */
function kahfWindowOpen(now: Date, times: PrayerTimes | null): boolean {
  const dow = now.getDay()
  if (dow === 5) return true // Friday, until Maghrib
  if (dow === 4 && times) {
    const mins = now.getHours() * 60 + now.getMinutes()
    return mins >= toMinutes(times.maghrib)
  }
  return false
}

export default function FridayPage({ times }: Props) {
  const [state, setState] = useState<FridayState>(() => getFriday())
  const now = new Date()
  const { key: fridayKey, isToday } = targetFriday(now, times)
  const kahfOpen = kahfWindowOpen(now, times)

  const update = (next: FridayState) => {
    setState(next)
    saveFriday(next)
  }

  const checked = state.checks[fridayKey] ?? []
  const toggleItem = (id: string) => {
    const next = checked.includes(id) ? checked.filter((x) => x !== id) : [...checked, id]
    update({ ...state, checks: { ...state.checks, [fridayKey]: next } })
  }

  const durood = Math.min(DUROOD_TARGET, state.durood[fridayKey] ?? 0)
  const duroodDone = durood >= DUROOD_TARGET
  const bumpDurood = () => {
    if (duroodDone) return
    tapHaptic(durood + 1 >= DUROOD_TARGET ? 30 : 10)
    update({ ...state, durood: { ...state.durood, [fridayKey]: durood + 1 } })
  }
  const resetDurood = () => {
    update({ ...state, durood: { ...state.durood, [fridayKey]: 0 } })
  }

  const fridayLabel = new Date(`${fridayKey}T12:00:00`).toLocaleDateString('bn-BD', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const doneCount = checked.length

  return (
    <div className="page-stack">
      <section className={`card ${kahfOpen ? 'kahf-open' : ''}`}>
        <h2 className="h2-icon"><Icon name="book-open" size={20} /> সূরা কাহফ</h2>
        {kahfOpen ? (
          <p className="gentle" style={{ marginTop: 0 }}>
            এখন সূরা কাহফ পড়ার সময় চলছে (বৃহস্পতিবার সূর্যাস্ত থেকে শুক্রবার সূর্যাস্ত পর্যন্ত)।
            যে ব্যক্তি জুমার দিনে সূরা কাহফ পড়ে, তার জন্য এক জুমা থেকে আরেক জুমা পর্যন্ত নূর
            আলোকিত থাকে।
          </p>
        ) : (
          <p className="muted">
            জুমার দিনে সূরা কাহফ পড়া সুন্নত — সময় শুরু হয় বৃহস্পতিবার সূর্যাস্ত (মাগরিব)
            থেকে, শেষ হয় শুক্রবার সূর্যাস্তে।
          </p>
        )}
      </section>

      <section className="card">
        <h2 className="h2-icon"><Icon name="check" size={20} /> জুমার চেকলিস্ট · {fridayLabel}</h2>
        <p className="muted">
          {isToday ? 'আজ জুমার দিন।' : 'আসন্ন জুমার প্রস্তুতি — আগেই tick দিয়ে রাখতে পারেন।'}{' '}
          {bn(doneCount)}/{bn(FRIDAY_ITEMS.length)}টি সম্পন্ন।
        </p>
        <div className="amol-list">
          {FRIDAY_ITEMS.map((item) => (
            <label key={item.id} className={`amol-item ${checked.includes(item.id) ? 'checked' : ''}`}>
              <input
                type="checkbox"
                checked={checked.includes(item.id)}
                onChange={() => toggleItem(item.id)}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
        {doneCount === FRIDAY_ITEMS.length && (
          <p className="gentle">আলহামদুলিল্লাহ, জুমার সব প্রস্তুতি সম্পন্ন</p>
        )}
      </section>

      <section className="card">
        <h2 className="h2-icon"><Icon name="tasbih" size={20} /> দরুদ কাউন্টার</h2>
        <p className="muted">
          জুমার দিনে বেশি বেশি দরুদ পড়া সুন্নত। বড় বৃত্তে ট্যাপ করুন — লক্ষ্য {bn(DUROOD_TARGET)} বার,
          পূরণ হলে count আর বাড়বে না।
        </p>
        <div className="zikir-circle-wrap">
          <button
            type="button"
            className={`zikir-circle ${duroodDone ? 'done' : ''}`}
            onClick={bumpDurood}
            aria-label={duroodDone ? 'দরুদ সম্পূর্ণ, লক্ষ্য পূরণ হয়েছে' : 'দরুদ গুনুন'}
          >
            <span className="zikir-ar-big">اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ</span>
            <span className="zikir-bn-big">আল্লাহুম্মা সাল্লি আলা মুহাম্মাদ</span>
            <span className="zikir-count-big">{bn(durood)}</span>
            {duroodDone ? (
              <span className="zikir-target zikir-done-label">✓ সম্পূর্ণ · লক্ষ্য পূরণ হয়েছে</span>
            ) : (
              <span className="zikir-target">লক্ষ্য {bn(DUROOD_TARGET)} · {bn(Math.round((durood / DUROOD_TARGET) * 100))}%</span>
            )}
          </button>
          <p className="zikir-meaning">হে আল্লাহ! মুহাম্মাদের উপর রহমত নাযিল করুন</p>
          <button type="button" className="btn-ghost" style={{ width: 'auto', marginTop: 0 }} onClick={resetDurood}>
            <Icon name="refresh" size={16} /> দরুদ রিসেট করুন
          </button>
        </div>
      </section>
    </div>
  )
}
