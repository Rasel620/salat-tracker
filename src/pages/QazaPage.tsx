import { useMemo, useState } from 'react'
import { PRAYERS } from '../lib/types'
import type { PrayerKey } from '../lib/types'
import {
  banglaDate,
  dateKey,
  getAllDays,
  getQaza,
  qazaRemaining,
  saveQaza,
  toBanglaDigits,
  type QazaState,
} from '../lib/storage'
import Icon from '../components/Icon'

const bn = (n: number) => toBanglaDigits(String(n))

/**
 * কাজা ট্র্যাকার — how many qaza prayers are owed, a daily make-up plan
 * with an estimated finish date, and one-tap "কাজা পড়লাম" logging.
 * The auto-suggestion only looks at days actually stored in the app's own
 * logs (past days where a prayer was left unmarked or marked হয়নি).
 */
export default function QazaPage() {
  const [qaza, setQaza] = useState<QazaState>(() => getQaza())
  const [savedNote, setSavedNote] = useState('')

  const update = (next: QazaState) => {
    setQaza(next)
    saveQaza(next)
  }

  const remaining = qazaRemaining(qaza)
  const totalRemaining = PRAYERS.reduce((s, p) => s + remaining[p.key], 0)
  const totalDone = PRAYERS.reduce((s, p) => s + qaza.done[p.key], 0)

  const suggestion = useMemo(() => {
    const counts: Record<PrayerKey, number> = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
    const today = dateKey()
    let daysCounted = 0
    for (const [date, log] of Object.entries(getAllDays())) {
      if (date >= today) continue // only finished days
      daysCounted++
      for (const p of PRAYERS) {
        const s = log.prayers[p.key]
        if (s === '' || s === 'hoyni') counts[p.key]++
      }
    }
    return { counts, daysCounted, total: PRAYERS.reduce((s, p) => s + counts[p.key], 0) }
  }, [])

  const acceptSuggestion = () => {
    const owed = { ...qaza.owed }
    for (const p of PRAYERS) owed[p.key] = Math.max(owed[p.key], suggestion.counts[p.key])
    update({ ...qaza, owed })
    setSavedNote('অ্যাপের হিসাব মোট কাজায় বসানো হয়েছে।')
  }

  const markDone = (key: PrayerKey, delta: number) => {
    const done = { ...qaza.done, [key]: Math.max(0, qaza.done[key] + delta) }
    update({ ...qaza, done })
    setSavedNote('')
  }

  const setOwed = (key: PrayerKey, value: number) => {
    const owed = { ...qaza.owed, [key]: Math.max(0, Math.min(100000, Math.floor(value) || 0)) }
    update({ ...qaza, owed })
    setSavedNote('')
  }

  const daysNeeded = qaza.dailyTarget > 0 ? Math.ceil(totalRemaining / qaza.dailyTarget) : 0
  const finishDate = new Date()
  finishDate.setDate(finishDate.getDate() + daysNeeded)

  return (
    <div className="page-stack">
      <section className="card">
        <h2 className="h2-icon"><Icon name="clock" size={20} /> মোট বাকি কাজা</h2>
        <div className="qaza-total">
          <span className="qaza-total-num">{bn(totalRemaining)}</span>
          <span className="qaza-total-label">ওয়াক্ত বাকি</span>
        </div>
        <p className="muted" style={{ textAlign: 'center' }}>
          এ পর্যন্ত কাজা পড়েছেন {bn(totalDone)} ওয়াক্ত।
        </p>
        <div className="qaza-rows">
          {PRAYERS.map((p) => (
            <div key={p.key} className="qaza-row">
              <div className="qaza-row-head">
                <span className="qaza-name">{p.bn}</span>
                <span className="qaza-remain">বাকি {bn(remaining[p.key])} ওয়াক্ত</span>
              </div>
              <div className="qaza-row-actions">
                <label className="qaza-owed">
                  মোট কাজা
                  <input
                    type="number"
                    min={0}
                    value={qaza.owed[p.key] || ''}
                    placeholder="০"
                    onChange={(e) => setOwed(p.key, Number(e.target.value))}
                    aria-label={`${p.bn} মোট কাজা`}
                  />
                </label>
                <button
                  type="button"
                  className="btn-primary qaza-done-btn"
                  disabled={remaining[p.key] <= 0}
                  onClick={() => markDone(p.key, 1)}
                >
                  <Icon name="check" size={17} /> কাজা পড়লাম
                </button>
                <button
                  type="button"
                  className="btn-mini"
                  disabled={qaza.done[p.key] <= 0}
                  onClick={() => markDone(p.key, -1)}
                  aria-label={`${p.bn} কাজা পড়া এক ধাপ ফেরত নিন`}
                >
                  <Icon name="undo" size={16} />
                </button>
              </div>
              <div className="qaza-done-line">পড়া হয়েছে {bn(qaza.done[p.key])} ওয়াক্ত</div>
            </div>
          ))}
        </div>
        {savedNote && <p className="gentle">{savedNote}</p>}
      </section>

      <section className="card">
        <h2>অ্যাপের হিসাব অনুযায়ী</h2>
        <p className="muted">
          অ্যাপে হিসাব রাখা গত {bn(suggestion.daysCounted)} দিনে যেসব নামাজ পড়া হয়নি বা
          mark করা হয়নি, সেগুলো গুনে এই সংখ্যাটি তৈরি। মোট প্রস্তাবিত কাজা:{' '}
          <strong>{bn(suggestion.total)} ওয়াক্ত</strong>
          {suggestion.total > 0 && (
            <>
              {' '}(ফজর {bn(suggestion.counts.fajr)}, যোহর {bn(suggestion.counts.dhuhr)}, আসর{' '}
              {bn(suggestion.counts.asr)}, মাগরিব {bn(suggestion.counts.maghrib)}, ইশা{' '}
              {bn(suggestion.counts.isha)})
            </>
          )}
          ।
        </p>
        <p className="muted">
          মনে রাখবেন: যেসব দিনে অ্যাপ খোলাই হয়নি, সেগুলো এই হিসাবে নেই — আগের জীবনের কাজা
          ওপরে নিজে লিখে যোগ করুন।
        </p>
        <button type="button" className="btn-primary" disabled={suggestion.total === 0} onClick={acceptSuggestion}>
          এই হিসাব মোট কাজায় বসান
        </button>
        <p className="muted" style={{ marginTop: 8 }}>
          বসালে প্রতিটি নামাজে বড় সংখ্যাটাই থাকবে — কমবে না, তাই দুবার চাপলেও হিসাব দ্বিগুণ হবে না।
        </p>
      </section>

      <section className="card">
        <h2>কাজা শেষ করার প্ল্যান</h2>
        <label className="field">
          প্রতিদিন কয় ওয়াক্ত কাজা পড়বেন?
          <input
            type="number"
            min={1}
            max={50}
            value={qaza.dailyTarget}
            onChange={(e) => {
              const v = Math.max(1, Math.min(50, Math.floor(Number(e.target.value)) || 1))
              update({ ...qaza, dailyTarget: v })
            }}
          />
        </label>
        {totalRemaining > 0 ? (
          <p className="gentle">
            এই গতিতে চললে {bn(daysNeeded)} দিন লাগবে — আনুমানিক শেষ হবে{' '}
            <strong>{banglaDate(finishDate)}</strong>। প্রতিদিনের ফরজ নামাজের সঙ্গে কাজা
            মিলিয়ে পড়লে হিসাব সহজ থাকে।
          </p>
        ) : (
          <p className="gentle">আলহামদুলিল্লাহ, হিসাব অনুযায়ী কোনো কাজা বাকি নেই</p>
        )}
      </section>
    </div>
  )
}
