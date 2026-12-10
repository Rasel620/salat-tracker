// নামাজের রাকাত — প্রতিটি নামাজে ফরজ, সুন্নত, ওয়াজিব ও নফল কয় রাকাত,
// হানাফি মাজহাব অনুযায়ী, পড়ার ক্রমে। উপরে রঙের ব্যাখ্যা, তারপর প্রতি
// ওয়াক্তের কার্ড, শেষে তাহাজ্জুদ/তারাবি/ঈদের ছোট নোট।
import type { CSSProperties } from 'react'
import { DAY_TOTALS, PRAYER_RAKATS, RAKAT_KINDS, type RakatKind } from '../lib/rakats'
import { toBanglaDigits } from '../lib/storage'
import Icon from '../components/Icon'

const bn = (n: number) => toBanglaDigits(String(n))

const KIND_STYLE: Record<RakatKind, CSSProperties> = {
  fard: { background: '#1B7A3D', color: '#fff', border: '1px solid #1B7A3D' },
  'sunnah-muakkadah': { background: '#E8D9B0', color: '#6B4E12', border: '1px solid #D9B380' },
  'sunnah-ghair': { background: 'transparent', color: '#8A6A1F', border: '1px solid #D9B380' },
  wajib: { background: '#B7791F', color: '#fff', border: '1px solid #B7791F' },
  nafl: { background: '#EFEAE0', color: '#6B6257', border: '1px solid #DDD3C0' },
}

const KIND_ORDER: RakatKind[] = ['fard', 'sunnah-muakkadah', 'sunnah-ghair', 'wajib', 'nafl']

export default function RakatsPage() {
  return (
    <div className="page-stack">
      <section className="card">
        <h2 className="h2-icon"><Icon name="sunrise" size={20} /> নামাজের রাকাত</h2>
        <p className="muted" style={{ margin: '4px 0 0' }}>
          প্রতিটি নামাজে কয় রাকাত ফরজ, সুন্নত, ওয়াজিব আর নফল — হানাফি মাজহাব অনুযায়ী, পড়ার ক্রমে।
        </p>

        <div style={{ marginTop: 16, padding: 12, borderRadius: 12, background: 'var(--card-2)' }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>দিনে মোট {bn(46)} রাকাত</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {DAY_TOTALS.map((t) => (
              <span
                key={t.kind}
                style={{ ...KIND_STYLE[t.kind], borderRadius: 999, padding: '4px 10px', fontSize: 13, fontWeight: 600 }}
              >
                {RAKAT_KINDS[t.kind].label} {bn(t.count)}
              </span>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 16, display: 'grid', gap: 8 }}>
          {KIND_ORDER.map((k) => (
            <div key={k} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <span
                style={{ ...KIND_STYLE[k], borderRadius: 999, padding: '3px 10px', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}
              >
                {RAKAT_KINDS[k].label}
              </span>
              <span className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>{RAKAT_KINDS[k].desc}</span>
            </div>
          ))}
        </div>
      </section>

      {PRAYER_RAKATS.map((p) => (
        <section className="card" key={p.id}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 20 }}>
              {p.name}
              {p.sub && (
                <span className="muted" style={{ fontSize: 13, fontWeight: 400, marginLeft: 8 }}>{p.sub}</span>
              )}
            </h2>
            <span
              style={{ background: '#1B7A3D', color: '#fff', borderRadius: 999, padding: '4px 12px', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap' }}
            >
              মোট {bn(p.total)} রাকাত
            </span>
          </div>
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            {p.rows.map((r, i) => (
              <div
                key={i}
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: i === 0 ? 'none' : '1px solid var(--border)' }}
              >
                <span
                  style={{ ...KIND_STYLE[r.kind], borderRadius: 999, padding: '3px 10px', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}
                >
                  {RAKAT_KINDS[r.kind].label}
                </span>
                <span style={{ flex: 1, fontSize: 15 }}>
                  {r.label}
                  {r.when && (
                    <span className="muted" style={{ fontSize: 13, marginLeft: 6 }}>· {r.when}</span>
                  )}
                </span>
                <span style={{ fontSize: 16, fontWeight: 700, whiteSpace: 'nowrap' }}>{bn(r.count)} রাকাত</span>
              </div>
            ))}
          </div>
          {p.note && (
            <p className="muted" style={{ fontSize: 14, margin: '12px 0 0' }}>{p.note}</p>
          )}
        </section>
      ))}

      <section className="card">
        <h2 className="h2-icon"><Icon name="moon" size={20} /> আরও</h2>
        <p style={{ margin: '8px 0 0', fontSize: 15, lineHeight: 1.7 }}>
          <b>তাহাজ্জুদ</b> — নফল, {bn(2)} থেকে {bn(12)} রাকাত। <b>তারাবি</b> — রমজানে {bn(20)} রাকাত সুন্নত।
          <b> ঈদের নামাজ</b> — {bn(2)} রাকাত ওয়াজিব।
        </p>
      </section>
    </div>
  )
}
