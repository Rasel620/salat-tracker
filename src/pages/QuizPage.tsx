import { useEffect, useState } from 'react'
import { QUIZ, QUIZ_CATEGORIES, type QuizQ } from '../lib/quizData'
import { toBanglaDigits } from '../lib/storage'
import Icon from '../components/Icon'

const BEST_KEY = 'salat-tracker-quiz-best'
const ROUND_SIZE = 10
const ALL = 'সব'

type Phase = 'start' | 'play' | 'done'

function loadBest(): Record<string, number> {
  try {
    const raw = localStorage.getItem(BEST_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const out: Record<string, number> = {}
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const n = Number(v)
      if (Number.isFinite(n) && n > 0) out[k] = Math.min(ROUND_SIZE, Math.floor(n))
    }
    return out
  } catch {
    return {}
  }
}

function shuffled<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function feedback(score: number): string {
  if (score >= 8) return 'মাশাআল্লাহ, চমৎকার!'
  if (score >= 5) return 'ভালো হয়েছে, আরও শিখুন'
  return 'চেষ্টা চালিয়ে যান, ইনশাআল্লাহ পারবেন'
}

export default function QuizPage() {
  const [category, setCategory] = useState<string>(ALL)
  const [phase, setPhase] = useState<Phase>('start')
  const [round, setRound] = useState<QuizQ[]>([])
  const [idx, setIdx] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [best, setBest] = useState<Record<string, number>>({})

  useEffect(() => {
    setBest(loadBest())
  }, [])

  const startRound = () => {
    const pool = category === ALL ? QUIZ : QUIZ.filter((q) => q.category === category)
    setRound(shuffled(pool).slice(0, ROUND_SIZE))
    setIdx(0)
    setSelected(null)
    setScore(0)
    setPhase('play')
  }

  const pick = (optIdx: number) => {
    if (selected !== null) return
    setSelected(optIdx)
    if (optIdx === round[idx].answer) setScore((s) => s + 1)
  }

  const finish = (finalScore: number) => {
    const prev = loadBest()
    if (finalScore > (prev[category] ?? 0)) {
      const next = { ...prev, [category]: finalScore }
      try {
        localStorage.setItem(BEST_KEY, JSON.stringify(next))
      } catch {
        // storage unavailable — score still shows for this session
      }
      setBest(next)
    }
    setPhase('done')
  }

  const next = () => {
    if (idx + 1 >= round.length) {
      finish(score)
    } else {
      setIdx((i) => i + 1)
      setSelected(null)
    }
  }

  const again = () => {
    setPhase('start')
    setRound([])
    setIdx(0)
    setSelected(null)
    setScore(0)
  }

  const current = round[idx]
  const bestForCat = best[category] ?? 0

  return (
    <div className="page-stack">
      {phase === 'start' && (
        <>
          <section className="card">
            <h2>
              <Icon name="sparkles" size={18} /> ইসলামি কুইজ
            </h2>
            <p className="muted" style={{ margin: '8px 0 0' }}>
              একটি রাউন্ডে ১০টি প্রশ্ন থাকবে। সঠিক উত্তরে ১ নম্বর করে পাবেন, আর প্রতিটি উত্তরের ব্যাখ্যাও শিখতে পারবেন।
            </p>
            <div className="cat-chips" role="group" aria-label="বিষয় বাছুন">
              {[ALL, ...QUIZ_CATEGORIES].map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`cat-chip ${category === c ? 'active' : ''}`}
                  onClick={() => setCategory(c)}
                  aria-pressed={category === c}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="stat-grid" style={{ marginTop: 16 }}>
              <div className="stat">
                <div className="stat-num">{toBanglaDigits(String(QUIZ.length))}</div>
                <div className="stat-label">মোট প্রশ্ন</div>
              </div>
              <div className="stat">
                <div className="stat-num">
                  <Icon name="medal" size={18} /> {bestForCat > 0 ? `${toBanglaDigits(String(bestForCat))}/১০` : '—'}
                </div>
                <div className="stat-label">সেরা স্কোর ({category})</div>
              </div>
            </div>
            <button type="button" className="btn-primary" style={{ marginTop: 16 }} onClick={startRound}>
              কুইজ শুরু
            </button>
          </section>
        </>
      )}

      {phase === 'play' && current && (
        <section className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span className="muted">
              প্রশ্ন {toBanglaDigits(String(idx + 1))}/{toBanglaDigits(String(round.length))}
            </span>
            <span className="muted">স্কোর: {toBanglaDigits(String(score))}</span>
          </div>
          <div
            style={{
              height: 6,
              borderRadius: 3,
              background: 'var(--card-2)',
              marginTop: 10,
              overflow: 'hidden',
            }}
            aria-hidden
          >
            <div
              style={{
                height: '100%',
                width: `${((idx + (selected !== null ? 1 : 0)) / round.length) * 100}%`,
                background: 'var(--accent)',
                borderRadius: 3,
              }}
            />
          </div>

          <h2 style={{ marginTop: 16 }}>{current.q}</h2>
          <div className="log-options" role="group" aria-label="উত্তরের বিকল্প">
            {current.options.map((opt, i) => {
              const isCorrect = i === current.answer
              const isPicked = i === selected
              const answered = selected !== null
              let borderColor: string | undefined
              let bg: string | undefined
              if (answered && isCorrect) {
                borderColor = '#2e7d32'
                bg = 'rgba(46, 125, 50, 0.12)'
              } else if (answered && isPicked) {
                borderColor = '#c62828'
                bg = 'rgba(198, 40, 40, 0.10)'
              }
              return (
                <button
                  key={i}
                  type="button"
                  className="log-opt"
                  style={{
                    minHeight: 48,
                    textAlign: 'left',
                    borderColor,
                    background: bg,
                  }}
                  onClick={() => pick(i)}
                  disabled={answered}
                  aria-pressed={isPicked}
                >
                  <span className="opt-icon" aria-hidden>
                    {answered && isCorrect ? (
                      <Icon name="check" size={18} />
                    ) : (
                      <span style={{ fontWeight: 600 }}>{toBanglaDigits(String(i + 1))}</span>
                    )}
                  </span>
                  <span>{opt}</span>
                </button>
              )
            })}
          </div>

          {selected !== null && (
            <div style={{ marginTop: 16 }}>
              <p className="gentle" style={{ margin: 0 }}>
                {selected === current.answer ? 'সঠিক উত্তর! মাশাআল্লাহ।' : `সঠিক উত্তর: ${current.options[current.answer]}`}
              </p>
              <p className="muted" style={{ margin: '8px 0 0' }}>
                {current.explain}
              </p>
              <button type="button" className="btn-primary" style={{ marginTop: 16 }} onClick={next}>
                {idx + 1 >= round.length ? 'ফলাফল দেখুন' : 'পরের প্রশ্ন'}
              </button>
            </div>
          )}
        </section>
      )}

      {phase === 'done' && (
        <section className="card" style={{ textAlign: 'center' }}>
          <Icon name="medal" size={40} />
          <h2 style={{ marginTop: 12 }}>আপনার স্কোর</h2>
          <div className="stat-num" style={{ fontSize: 40 }}>
            {toBanglaDigits(String(score))}/{toBanglaDigits(String(round.length))}
          </div>
          <p className="gentle" style={{ marginTop: 8 }}>
            {feedback(score)}
          </p>
          <p className="muted">
            বিষয়: {category}
            {bestForCat > 0 && <> · সেরা স্কোর: {toBanglaDigits(String(Math.max(bestForCat, score)))}/১০</>}
          </p>
          <button type="button" className="btn-primary" onClick={again}>
            আবার খেলুন
          </button>
        </section>
      )}
    </div>
  )
}
