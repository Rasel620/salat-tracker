import { useEffect, useRef, useState } from 'react'
import type { DayLog } from '../lib/types'
import { AMOL_ITEMS, ZIKIRS } from '../lib/types'
import { clampZikir, clampZikirCount, formatTime12, toBanglaDigits } from '../lib/storage'
import { tapHaptic } from '../lib/haptics'
import Icon from './Icon'

interface Props {
  log: DayLog
  onChange: (log: DayLog) => void
  /** Last-third-of-night start (HH:MM), for the Tahajjud card. */
  lastThird: string | null
}

const GROUPS: { title: string; ids: string[] }[] = [
  { title: 'অন্যান্য দৈনন্দিন আমল', ids: ['fajr-sunnah', 'sura-mulk', 'tahajjud-niyat'] },
  { title: 'সকাল-সন্ধ্যার আজকার', ids: ['morning-azkar', 'evening-azkar'] },
  { title: 'কুরআন ও দরুদ', ids: ['quran', 'durud', 'istighfar'] },
]

export default function AmolTab({ log, onChange, lastThird }: Props) {
  const [activeZikir, setActiveZikir] = useState(ZIKIRS[0].id)
  const [shaking, setShaking] = useState(false)

  // Rapid-tap safe zikir counts: taps update local state immediately and
  // the save to the parent is debounced, so fast taps are never lost.
  // Counts are clamped to each zikir's target everywhere they are used.
  const [localZikir, setLocalZikir] = useState<Record<string, number>>(() => clampZikir(log.zikir ?? {}))
  const logRef = useRef(log)
  logRef.current = log
  const localRef = useRef(localZikir)
  localRef.current = localZikir
  const saveTimer = useRef<number | undefined>(undefined)

  // A new day (midnight rollover) starts from that day's saved counts.
  useEffect(() => {
    const next = clampZikir(logRef.current.zikir ?? {})
    setLocalZikir(next)
    localRef.current = next
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [log.date])

  // Flush a pending debounced save if the tab unmounts mid-burst.
  useEffect(() => {
    return () => {
      if (saveTimer.current !== undefined) {
        window.clearTimeout(saveTimer.current)
        saveTimer.current = undefined
        onChange({ ...logRef.current, zikir: localRef.current })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleAmol = (id: string) => {
    const amol = log.amol ?? {}
    onChange({ ...log, amol: { ...amol, [id]: !amol[id] } })
  }
  const bumpZikir = (id: string) => {
    const target = ZIKIRS.find((x) => x.id === id)?.target ?? 0
    const cur = clampZikirCount(id, localRef.current[id] ?? 0)
    if (cur >= target) {
      // Target already reached: the count must NOT grow past the target.
      // Tapping the big circle only shakes it as a "done" signal.
      if (id === activeZikir) setShaking(true)
      return
    }
    const next = { ...localRef.current, [id]: cur + 1 }
    setLocalZikir(next)
    localRef.current = next
    // Light haptic per tap; a firmer buzz the moment the target completes.
    tapHaptic(cur + 1 >= target ? 30 : 10)
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = undefined
      onChange({ ...logRef.current, zikir: localRef.current })
    }, 250)
  }
  const resetZikir = (id: string) => {
    window.clearTimeout(saveTimer.current)
    saveTimer.current = undefined
    const next = { ...localRef.current, [id]: 0 }
    setLocalZikir(next)
    localRef.current = next
    onChange({ ...logRef.current, zikir: next })
  }
  const doneAmol = AMOL_ITEMS.filter((a) => (log.amol ?? {})[a.id]).length
  const totalAmol = AMOL_ITEMS.length
  const lanternLit = doneAmol / totalAmol
  const z = ZIKIRS.find((x) => x.id === activeZikir) ?? ZIKIRS[0]
  const zCount = clampZikirCount(z.id, localZikir[z.id] ?? 0)
  const zDone = zCount >= z.target
  // Percent is count/target*100 on the CLAMPED count, hard-capped at 100 —
  // it can never read above 100%.
  const zPct = Math.min(100, Math.round((zCount / z.target) * 100))
  const totalZikir = ZIKIRS.reduce((s, x) => s + clampZikirCount(x.id, localZikir[x.id] ?? 0), 0)

  return (
    <div>
      {/* Tahajjud/Witr live here since 2026-12-12 — home's Namaz tab is
          only the five waqt toggles now (Rasel). */}
      <section className="card tahajjud-card">
        <div className="tahajjud-head">
          <h2 className="h2-icon"><Icon name="moon" size={20} /> তাহাজ্জুদ ও বিতর</h2>
          <span className="tahajjud-third">
            শেষ তৃতীয়াংশ শুরু {lastThird ? formatTime12(lastThird) : '…'}
          </span>
        </div>
        <div className="toggle-row">
          <button type="button" className={`toggle-btn ${log.tahajjud ? 'on' : ''}`} aria-pressed={log.tahajjud} onClick={() => onChange({ ...log, tahajjud: !log.tahajjud })}>
            {log.tahajjud ? (
              <>
                <span className="toggle-state">আবার ট্যাপ করলে উঠে যাবে</span>
                <span className="toggle-action"><Icon name="check" size={17} /> তাহাজ্জুদ পড়া হয়েছে</span>
              </>
            ) : (
              <>
                <span className="toggle-state">পড়া হয়নি</span>
                <span className="toggle-action"><Icon name="circle" size={17} /> তাহাজ্জুদ পড়েছি</span>
              </>
            )}
          </button>
          <button type="button" className={`toggle-btn ${log.witr ? 'on' : ''}`} aria-pressed={log.witr} onClick={() => onChange({ ...log, witr: !log.witr })}>
            {log.witr ? (
              <>
                <span className="toggle-state">আবার ট্যাপ করলে উঠে যাবে</span>
                <span className="toggle-action"><Icon name="check" size={17} /> বিতর পড়া হয়েছে</span>
              </>
            ) : (
              <>
                <span className="toggle-state">পড়া হয়নি</span>
                <span className="toggle-action"><Icon name="circle" size={17} /> বিতর পড়েছি</span>
              </>
            )}
          </button>
        </div>
        {log.tahajjud && (
          <label className="field">
            তাহাজ্জুদের রাকাত
            <input type="number" min={0} max={12} value={log.tahajjudRakat ?? 0} onChange={(e) => onChange({ ...log, tahajjudRakat: Math.min(12, Math.max(0, Number(e.target.value) || 0)) })} />
          </label>
        )}
      </section>
      <section className="card">
        <h2>আজকের আমল</h2>
        <div className="lantern-wrap">
          <svg className="lantern" width="72" height="96" viewBox="0 0 72 96" role="img" aria-label={`লণ্ঠন ${Math.round(lanternLit * 100)}% জ্বলছে`}>
            <path d="M36 4 L44 12 H28 Z" fill="var(--gold)" />
            <rect x="24" y="12" width="24" height="8" rx="3" fill="var(--accent)" />
            <path d="M20 20 H52 L58 78 Q58 88 48 88 H24 Q14 88 14 78 Z" fill="none" stroke="var(--accent)" strokeWidth="3" />
            <ellipse
              className="lantern-flame"
              cx="36" cy="56" rx="13" ry="20"
              fill="var(--gold)"
              opacity={0.25 + lanternLit * 0.75}
            />
            <circle cx="36" cy="56" r="7" fill="var(--amber)" opacity={lanternLit > 0 ? 1 : 0.25} />
            <text x="36" y="98" textAnchor="middle" fontSize="0" fill="none" />
          </svg>
          <div>
            <div className="lantern-title">
              {doneAmol === 0
                ? 'লণ্ঠনটি এখনো নিভে আছে — একটি আমল দিয়ে শুরু করুন'
                : doneAmol === totalAmol
                  ? 'আলহামদুলিল্লাহ, লণ্ঠন পুরো জ্বলছে'
                  : `লণ্ঠন ${toBanglaDigits(String(Math.round(lanternLit * 100)))}% জ্বলছে — আরও ${toBanglaDigits(String(totalAmol - doneAmol))}টি আমল বাকি`}
            </div>
            <div className="muted" style={{ margin: '4px 0 0' }}>
              প্রতিটি আমলে লণ্ঠন আরও উজ্জ্বল হয়। মিস হলে লণ্ঠন নিভে যায় না — কাল আবার জ্বালান।
            </div>
            <div className="lantern-stars" aria-hidden>
              {Array.from({ length: totalAmol }, (_, i) => (
                <span key={i} className={i < doneAmol ? 'lit' : ''}>
                  <Icon name="star" size={14} filled={i < doneAmol} />
                </span>
              ))}
            </div>
          </div>
        </div>

        {GROUPS.map((g) => (
          <div key={g.title} className="amol-group">
            <h3>{g.title}</h3>
            <div className="amol-list">
              {g.ids.map((id) => {
                const a = AMOL_ITEMS.find((x) => x.id === id)
                if (!a) return null
                return (
                  <label key={a.id} className={`amol-item ${(log.amol ?? {})[a.id] ? 'checked' : ''}`}>
                    <input type="checkbox" checked={!!(log.amol ?? {})[a.id]} onChange={() => toggleAmol(a.id)} />
                    <span>{a.label}</span>
                  </label>
                )
              })}
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <h2>কুরআন তিলাওয়াত</h2>
        <div className="field-row">
          <label className="field">
            পৃষ্ঠা
            <input type="number" min={0} value={log.tilawatPages ?? 0} onChange={(e) => onChange({ ...log, tilawatPages: Math.max(0, Number(e.target.value) || 0) })} />
          </label>
          <label className="field">
            মিনিট
            <input type="number" min={0} value={log.tilawatMinutes ?? 0} onChange={(e) => onChange({ ...log, tilawatMinutes: Math.max(0, Number(e.target.value) || 0) })} />
          </label>
        </div>
        <label className="field">
          নোট
          <textarea rows={2} value={log.note ?? ''} placeholder="আজ কী পড়লেন / মনে রাখার কথা…" onChange={(e) => onChange({ ...log, note: e.target.value })} />
        </label>
      </section>

      <section className="card">
        <h2>জিকির কাউন্টার</h2>
        <p className="muted">বড় বৃত্তে ট্যাপ করুন।</p>
        <div className="zikir-picker">
          {ZIKIRS.map((x) => (
            <button key={x.id} type="button" className={`zikir-pick ${x.id === activeZikir ? 'active' : ''}`} onClick={() => setActiveZikir(x.id)}>
              {x.bn}
            </button>
          ))}
        </div>
        <div className="zikir-circle-wrap">
          <button
            type="button"
            className={`zikir-circle ${zDone ? 'done' : ''} ${shaking ? 'shake' : ''}`}
            onClick={() => bumpZikir(z.id)}
            onAnimationEnd={() => setShaking(false)}
            aria-label={zDone ? `${z.bn} সম্পূর্ণ, লক্ষ্য পূরণ হয়েছে` : `${z.bn} গুনুন`}
          >
            <span className="zikir-ar-big">{z.arabic}</span>
            <span className="zikir-bn-big">{z.translit ?? z.bn}</span>
            <span className="zikir-count-big">{toBanglaDigits(String(zCount))}</span>
            {zDone ? (
              <span className="zikir-target zikir-done-label">✓ সম্পূর্ণ · লক্ষ্য {toBanglaDigits(String(z.target))} পূরণ হয়েছে</span>
            ) : (
              <span className="zikir-target">লক্ষ্য {toBanglaDigits(String(z.target))} · {toBanglaDigits(String(zPct))}%</span>
            )}
          </button>
          <p className="zikir-meaning">{z.meaning}</p>
          <button type="button" className="btn-ghost" style={{ width: 'auto', marginTop: 0 }} onClick={() => resetZikir(z.id)}>
            <Icon name="refresh" size={16} /> {z.bn} রিসেট করুন
          </button>
        </div>
        <div className="zikir-list">
          {ZIKIRS.map((x) => {
            const count = clampZikirCount(x.id, localZikir[x.id] ?? 0)
            const done = count >= x.target
            const pct = Math.min(100, Math.round((count / x.target) * 100))
            return (
              <div key={x.id} className={`zikir-row ${done ? 'done' : ''}`}>
                <button type="button" className="zikir-main" onClick={() => { setActiveZikir(x.id); bumpZikir(x.id) }}>
                  <span className="zikir-ar">{x.arabic}</span>
                  <span className="zikir-bn">{x.bn} · লক্ষ্য {toBanglaDigits(String(x.target))} · {toBanglaDigits(String(pct))}%</span>
                </button>
                <div className="zikir-count">{done ? <Icon name="check" size={16} /> : ''}{toBanglaDigits(String(count))}</div>
                <button type="button" className="zikir-reset" onClick={() => resetZikir(x.id)} aria-label="রিসেট"><Icon name="refresh" size={17} /></button>
              </div>
            )
          })}
        </div>
        <p className="muted" style={{ textAlign: 'center', margin: '10px 0 0' }}>
          আজ মোট জিকির: {toBanglaDigits(String(totalZikir))} বার
        </p>
      </section>
    </div>
  )
}
