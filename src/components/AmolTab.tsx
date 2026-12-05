import type { DayLog } from '../lib/types'
import { AMOL_ITEMS, ZIKIRS } from '../lib/types'
import { toBanglaDigits } from '../lib/storage'

interface Props {
  log: DayLog
  onChange: (log: DayLog) => void
}

export default function AmolTab({ log, onChange }: Props) {
  const toggleAmol = (id: string) => {
    onChange({ ...log, amol: { ...log.amol, [id]: !log.amol[id] } })
  }
  const bumpZikir = (id: string) => {
    onChange({ ...log, zikir: { ...log.zikir, [id]: (log.zikir[id] ?? 0) + 1 } })
  }
  const resetZikir = (id: string) => {
    onChange({ ...log, zikir: { ...log.zikir, [id]: 0 } })
  }
  const doneAmol = AMOL_ITEMS.filter((a) => log.amol[a.id]).length

  return (
    <div>
      <section className="card">
        <h2>তাহাজ্জুদ ও বিতর</h2>
        <div className="toggle-row">
          <button
            type="button"
            className={`toggle-btn ${log.tahajjud ? 'on' : ''}`}
            onClick={() => onChange({ ...log, tahajjud: !log.tahajjud })}
          >
            🌙 তাহাজ্জুদ {log.tahajjud ? 'পড়েছি' : 'পড়িনি'}
          </button>
          <button
            type="button"
            className={`toggle-btn ${log.witr ? 'on' : ''}`}
            onClick={() => onChange({ ...log, witr: !log.witr })}
          >
            বিতর {log.witr ? 'পড়েছি' : 'পড়িনি'}
          </button>
        </div>
        {log.tahajjud && (
          <label className="field">
            তাহাজ্জুদের রাকাত
            <input
              type="number" min={0} max={12}
              value={log.tahajjudRakat}
              onChange={(e) => onChange({ ...log, tahajjudRakat: Number(e.target.value) || 0 })}
            />
          </label>
        )}
      </section>

      <section className="card">
        <h2>দৈনিক আমল ({toBanglaDigits(String(doneAmol))}/{toBanglaDigits(String(AMOL_ITEMS.length))})</h2>
        <div className="amol-list">
          {AMOL_ITEMS.map((a) => (
            <label key={a.id} className={`amol-item ${log.amol[a.id] ? 'checked' : ''}`}>
              <input type="checkbox" checked={!!log.amol[a.id]} onChange={() => toggleAmol(a.id)} />
              <span>{a.label}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>কুরআন তিলাওয়াত</h2>
        <div className="field-row">
          <label className="field">
            পৃষ্ঠা
            <input type="number" min={0} value={log.tilawatPages} onChange={(e) => onChange({ ...log, tilawatPages: Number(e.target.value) || 0 })} />
          </label>
          <label className="field">
            মিনিট
            <input type="number" min={0} value={log.tilawatMinutes} onChange={(e) => onChange({ ...log, tilawatMinutes: Number(e.target.value) || 0 })} />
          </label>
        </div>
        <label className="field">
          নোট
          <textarea rows={2} value={log.note} placeholder="আজ কী পড়লেন / মনে রাখার কথা…" onChange={(e) => onChange({ ...log, note: e.target.value })} />
        </label>
      </section>

      <section className="card">
        <h2>জিকির কাউন্টার</h2>
        <p className="muted">জিকিরে ট্যাপ করুন — লক্ষ্য পূরণ হলে সবুজ হবে।</p>
        <div className="zikir-list">
          {ZIKIRS.map((z) => {
            const count = log.zikir[z.id] ?? 0
            const done = count >= z.target
            return (
              <div key={z.id} className={`zikir-row ${done ? 'done' : ''}`}>
                <button type="button" className="zikir-main" onClick={() => bumpZikir(z.id)}>
                  <span className="zikir-ar">{z.arabic}</span>
                  <span className="zikir-bn">{z.bn} · লক্ষ্য {toBanglaDigits(String(z.target))}</span>
                </button>
                <div className="zikir-count">{toBanglaDigits(String(count))}</div>
                <button type="button" className="zikir-reset" onClick={() => resetZikir(z.id)} aria-label="রিসেট">↺</button>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
