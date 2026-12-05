import { useState } from 'react'
import { DUAS, SURAS, ZIKIRS } from '../lib/types'
import { toBanglaDigits } from '../lib/storage'

export default function DuaLibrary() {
  const [open, setOpen] = useState<number | null>(null)
  return (
    <div>
      <section className="card">
        <h2>দোয়া লাইব্রেরি</h2>
        <p className="muted">দোয়ায় ট্যাপ করলে আরবি, উচ্চারণ ও বাংলা অর্থ দেখা যাবে।</p>
        <div className="dua-list">
          {DUAS.map((d, i) => (
            <div key={d.title} className="dua-item">
              <button type="button" className="dua-head" onClick={() => setOpen(open === i ? null : i)}>
                <span>{d.title}</span>
                <span aria-hidden>{open === i ? '▴' : '▾'}</span>
              </button>
              {open === i && (
                <div className="dua-body">
                  <p className="dua-ar">{d.arabic}</p>
                  <p><strong>উচ্চারণ:</strong> {d.translit}</p>
                  <p><strong>অর্থ:</strong> {d.meaning}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>সূরা গাইড</h2>
        <div className="sura-list">
          {SURAS.map((s) => (
            <div key={s.name} className="sura-item">
              <div className="sura-name">{s.name}</div>
              <div className="muted">{s.info}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>জিকিরের তালিকা</h2>
        <div className="sura-list">
          {ZIKIRS.map((z) => (
            <div key={z.id} className="sura-item">
              <div className="sura-name">{z.arabic} — {z.bn}</div>
              <div className="muted">লক্ষ্য: {toBanglaDigits(String(z.target))} বার</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
