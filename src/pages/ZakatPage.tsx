import { useEffect, useMemo, useState } from 'react'
import { toBanglaDigits } from '../lib/storage'
import Icon from '../components/Icon'

const STORAGE_KEY = 'salat-tracker-zakat'

/** সোনার নিসাব (গ্রাম) ও রুপার নিসাব (গ্রাম) */
const GOLD_NISAB_GRAMS = 87.48
const SILVER_NISAB_GRAMS = 612.36
const ZAKAT_RATE = 0.025

const bn = (n: number | string) => toBanglaDigits(String(n))
const fmtMoney = (n: number) => `৳${toBanglaDigits(Math.round(n).toLocaleString('en-US'))}`

interface ZakatState {
  cash: string
  bank: string
  goldGrams: string
  silverGrams: string
  business: string
  receivables: string
  debts: string
  goldPrice: string
  silverPrice: string
}

const DEFAULTS: ZakatState = {
  cash: '',
  bank: '',
  goldGrams: '',
  silverGrams: '',
  business: '',
  receivables: '',
  debts: '',
  goldPrice: '13000',
  silverPrice: '150',
}

function load(): ZakatState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<ZakatState>) }
  } catch {
    // দূষিত সংরক্ষিত মান থাকলে ডিফল্ট দিয়ে শুরু
  }
  return DEFAULTS
}

const num = (s: string): number => {
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/**
 * যাকাত ক্যালকুলেটর — নগদ, ব্যাংক, সোনা, রুপা, ব্যবসার পণ্য ও পাওনা
 * যোগ করে ঋণ বাদ দিয়ে মোট যাকাতযোগ্য সম্পদ বের করে। নিসাব পূর্ণ হলে
 * ২.৫% যাকাত হিসাব করে। মানগুলো localStorage-এ সংরক্ষিত থাকে।
 */
export default function ZakatPage() {
  const [v, setV] = useState<ZakatState>(load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(v))
    } catch {
      // সংরক্ষণ ব্যর্থ হলেও হিসাব চলবে
    }
  }, [v])

  const set = (key: keyof ZakatState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setV((prev) => ({ ...prev, [key]: e.target.value }))

  const calc = useMemo(() => {
    const cash = num(v.cash)
    const bank = num(v.bank)
    const goldValue = num(v.goldGrams) * num(v.goldPrice)
    const silverValue = num(v.silverGrams) * num(v.silverPrice)
    const business = num(v.business)
    const receivables = num(v.receivables)
    const debts = num(v.debts)
    const gross = cash + bank + goldValue + silverValue + business + receivables
    const net = gross - debts
    const goldNisab = GOLD_NISAB_GRAMS * num(v.goldPrice)
    const silverNisab = SILVER_NISAB_GRAMS * num(v.silverPrice)
    const useSilver = silverNisab <= goldNisab
    const threshold = useSilver ? silverNisab : goldNisab
    const due = net >= threshold && threshold > 0
    const zakat = due ? net * ZAKAT_RATE : 0
    return {
      cash,
      bank,
      goldValue,
      silverValue,
      business,
      receivables,
      debts,
      gross,
      net,
      goldNisab,
      silverNisab,
      useSilver,
      threshold,
      due,
      zakat,
    }
  }, [v])

  const breakdown: { label: string; value: number; negative?: boolean }[] = [
    { label: 'নগদ টাকা', value: calc.cash },
    { label: 'ব্যাংক ব্যালান্স', value: calc.bank },
    { label: `সোনা (${bn(v.goldGrams || '০')} গ্রাম)`, value: calc.goldValue },
    { label: `রুপা (${bn(v.silverGrams || '০')} গ্রাম)`, value: calc.silverValue },
    { label: 'ব্যবসার পণ্য', value: calc.business },
    { label: 'পাওনা টাকা', value: calc.receivables },
    { label: 'ঋণ/দেনা (বাদ)', value: calc.debts, negative: true },
  ]

  return (
    <div className="page-stack">
      <section className="card">
        <h2><Icon name="chart" size={20} /> যাকাত ক্যালকুলেটর</h2>
        <p className="gentle">
          যাকাত সম্পদের ২.৫%। নিসাব পরিমাণ সম্পদ এক হিজরি বছর অতিক্রম করলে
          সেই সম্পদের ওপর যাকাত ফরজ হয়।
        </p>

        <label className="field">
          নগদ টাকা (৳)
          <input type="number" inputMode="decimal" min="0" value={v.cash} onChange={set('cash')} placeholder="০" aria-label="নগদ টাকা" />
        </label>
        <label className="field">
          ব্যাংক ব্যালান্স (৳)
          <input type="number" inputMode="decimal" min="0" value={v.bank} onChange={set('bank')} placeholder="০" aria-label="ব্যাংক ব্যালান্স" />
        </label>
        <div className="field-row">
          <label className="field">
            সোনা (গ্রাম)
            <input type="number" inputMode="decimal" min="0" value={v.goldGrams} onChange={set('goldGrams')} placeholder="০" aria-label="সোনা গ্রাম" />
          </label>
          <label className="field">
            রুপা (গ্রাম)
            <input type="number" inputMode="decimal" min="0" value={v.silverGrams} onChange={set('silverGrams')} placeholder="০" aria-label="রুপা গ্রাম" />
          </label>
        </div>
        <label className="field">
          ব্যবসার পণ্য (৳)
          <input type="number" inputMode="decimal" min="0" value={v.business} onChange={set('business')} placeholder="০" aria-label="ব্যবসার পণ্য" />
        </label>
        <label className="field">
          পাওনা টাকা (৳)
          <input type="number" inputMode="decimal" min="0" value={v.receivables} onChange={set('receivables')} placeholder="০" aria-label="পাওনা টাকা" />
        </label>
        <label className="field">
          ঋণ/দেনা (৳) — মোট থেকে বাদ যাবে
          <input type="number" inputMode="decimal" min="0" value={v.debts} onChange={set('debts')} placeholder="০" aria-label="ঋণ বা দেনা" />
        </label>

        <div className="field-row">
          <label className="field">
            সোনা প্রতি গ্রাম (৳) — বদলানো যায়
            <input type="number" inputMode="decimal" min="0" value={v.goldPrice} onChange={set('goldPrice')} placeholder="১৩০০০" aria-label="সোনা প্রতি গ্রাম দাম" />
          </label>
          <label className="field">
            রুপা প্রতি গ্রাম (৳) — বদলানো যায়
            <input type="number" inputMode="decimal" min="0" value={v.silverPrice} onChange={set('silverPrice')} placeholder="১৫০" aria-label="রুপা প্রতি গ্রাম দাম" />
          </label>
        </div>
        <p className="muted">
          সোনা ও রুপার বাজারদর বদলালে উপরের দাম বদলে নিন — নিসাব ও যাকাত
          নতুন দামেই হিসাব হবে।
        </p>
      </section>

      <section className="card">
        <h2>নিসাব</h2>
        <div className="stat-grid">
          <div className="stat">
            <div className="stat-num">{fmtMoney(calc.goldNisab)}</div>
            <div className="stat-label">সোনার নিসাব (৮৭.৪৮ গ্রাম)</div>
          </div>
          <div className="stat">
            <div className="stat-num">{fmtMoney(calc.silverNisab)}</div>
            <div className="stat-label">রুপার নিসাব (৬১২.৩৬ গ্রাম)</div>
          </div>
        </div>
        <p className="gentle">
          {calc.useSilver
            ? 'নিসাব ধরা হয়েছে রুপার হিসাবে, কারণ রুপার নিসাব সোনার নিসাবের চেয়ে কম — সতর্কতার জন্য কম নিসাবেই যাকাত ধরা হয়।'
            : 'নিসাব ধরা হয়েছে সোনার হিসাবে, কারণ বর্তমান দামে সোনার নিসাব রুপার নিসাবের চেয়ে কম।'}
        </p>
      </section>

      <section className="card">
        <h2>হিসাবের বিবরণ</h2>
        {breakdown.map((row) => (
          <div
            key={row.label}
            style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border)' }}
          >
            <span>{row.label}</span>
            <span style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
              {row.negative ? '− ' : ''}{fmtMoney(row.value)}
            </span>
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0 0' }}>
          <span style={{ fontWeight: 700 }}>মোট যাকাতযোগ্য সম্পদ</span>
          <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{fmtMoney(Math.max(0, calc.net))}</span>
        </div>
      </section>

      <section className="card">
        <h2>ফলাফল</h2>
        <div className="stat-grid">
          <div className="stat">
            <div className="stat-num">{fmtMoney(calc.threshold)}</div>
            <div className="stat-label">নিসাব সীমা</div>
          </div>
          <div className="stat">
            <div className="stat-num">{calc.due ? 'হ্যাঁ' : 'না'}</div>
            <div className="stat-label">যাকাত কি ফরজ হয়েছে?</div>
          </div>
        </div>
        {calc.due ? (
          <p className="gentle" style={{ fontSize: 16 }}>
            <Icon name="check" size={18} /> আপনার সম্পদ নিসাব পূর্ণ করেছে।
            আপনার যাকাত <strong>{fmtMoney(calc.zakat)}</strong> (মোট সম্পদের ২.৫%)।
          </p>
        ) : (
          <p className="gentle">
            আপনার মোট সম্পদ এখনো নিসাব সীমায় পৌঁছায়নি, তাই এই হিসাব অনুযায়ী
            যাকাত ফরজ হয়নি।
          </p>
        )}
        <button
          type="button"
          className="btn-ghost"
          onClick={() => setV(DEFAULTS)}
        >
          সব মান মুছে ফেলুন
        </button>
        <p className="muted">
          এটি একটি সাধারণ হিসাবের সাহায্যকারী — সঠিক মাসআলার জন্য স্থানীয়
          আলেমের সঙ্গে পরামর্শ করুন।
        </p>
      </section>
    </div>
  )
}
