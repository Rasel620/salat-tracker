// নামাজের দোয়া ও তাসবিহ — নামাজের ধাপের ক্রমে, আরবি + বাংলা উচ্চারণ +
// বাংলা অর্থ + শুনুন। কুরআনের অংশের অডিও EveryAyah-আলাফাসী, বাকি
// দোয়ার অডিও HisnMuslim (hisnmuslim.com) — দুটোই আগে যাচাই করা।
// "সব শুনুন" ধাপে ধাপে সব দোয়া একটার পর একটা বাজায়; পেজ ছাড়লে থামে।
import { useEffect, useRef, useState } from 'react'
import { NAMAZ_DUAS, NAMAZ_DUA_GROUPS, type NamazDua, type NamazDuaAudio } from '../lib/namazDuas'
import { toBanglaDigits } from '../lib/storage'

const everyAyahUrl = (surahNo: number, ayahNo: number) =>
  `https://everyayah.com/data/Alafasy_128kbps/${String(surahNo).padStart(3, '0')}${String(ayahNo).padStart(3, '0')}.mp3`

/** এক লাইনের অডিওকে URL-তালিকায় ভাঙে। */
function audioUrls(a: NamazDuaAudio): string[] {
  if (!a) return []
  if (a.kind === 'hisn') return [a.url]
  if (a.kind === 'ayah') return [everyAyahUrl(a.surah, a.ayah)]
  const urls: string[] = []
  for (let n = a.from; n <= a.to; n++) urls.push(everyAyahUrl(a.surah, n))
  return urls
}

/** দোয়ার সব লাইনের অডিও একটানা তালিকায় — প্রতিটা এন্ট্রি কোন লাইনের। */
function itemQueue(d: NamazDua): { url: string; line: number }[] {
  const q: { url: string; line: number }[] = []
  d.lines.forEach((l, i) => {
    for (const url of audioUrls(l.audio)) q.push({ url, line: i })
  })
  return q
}

interface Playing {
  itemId: string
  line: number
}

export default function NamazDuasPage() {
  const [showAr, setShowAr] = useState(true)
  const [showTr, setShowTr] = useState(true)
  const [showBn, setShowBn] = useState(true)
  const [playing, setPlaying] = useState<Playing | null>(null)
  const [paused, setPaused] = useState(false)
  const [playAll, setPlayAll] = useState(false)
  const [audioError, setAudioError] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  // চলমান সারির ভেতরে কোথায় আছি — pause/resume আর "সব শুনুন"-এর জন্য।
  const queueRef = useRef<{ url: string; line: number; itemId: string }[]>([])
  const posRef = useRef(0)

  const stopAudio = () => {
    const a = audioRef.current
    if (a) {
      a.pause()
      a.onended = null
      a.onerror = null
    }
    queueRef.current = []
    posRef.current = 0
    setPlaying(null)
    setPaused(false)
    setPlayAll(false)
  }

  useEffect(() => stopAudio, [])

  const playAt = (pos: number) => {
    const q = queueRef.current
    if (pos >= q.length) {
      stopAudio()
      return
    }
    posRef.current = pos
    const entry = q[pos]
    const a = audioRef.current ?? (audioRef.current = new Audio())
    a.onended = () => playAt(pos + 1)
    a.onerror = () => {
      setAudioError(true)
      stopAudio()
    }
    a.src = entry.url
    setPlaying({ itemId: entry.itemId, line: entry.line })
    setPaused(false)
    setAudioError(false)
    a.play().catch(() => {
      setAudioError(true)
      stopAudio()
    })
  }

  /** একটা দোয়া শোনা — তার লাইনগুলো একটার পর একটা। */
  const playItem = (d: NamazDua) => {
    stopAudio()
    queueRef.current = itemQueue(d).map((e) => ({ ...e, itemId: d.id }))
    if (queueRef.current.length === 0) return
    playAt(0)
  }

  /** সব দোয়া ধাপের ক্রমে — শুধু যেগুলোর অডিও আছে। */
  const togglePlayAll = () => {
    if (playing || paused) {
      stopAudio()
      return
    }
    const q: { url: string; line: number; itemId: string }[] = []
    for (const d of NAMAZ_DUAS) {
      for (const e of itemQueue(d)) q.push({ ...e, itemId: d.id })
    }
    if (q.length === 0) return
    queueRef.current = q
    setPlayAll(true)
    playAt(0)
  }

  const togglePause = () => {
    const a = audioRef.current
    if (!a || !playing) return
    if (paused) {
      a.play().catch(() => {
        setAudioError(true)
        stopAudio()
      })
      setPaused(false)
    } else {
      a.pause()
      setPaused(true)
    }
  }

  const hasAudio = (d: NamazDua) => itemQueue(d).length > 0
  const isItemPlaying = (d: NamazDua) => playing?.itemId === d.id

  return (
    <div className="page-stack">
      <p className="muted">
        নামাজের প্রতিটি ধাপে যা পড়তে হয় — ধাপে ধাপে, আরবি, বাংলা উচ্চারণ ও অর্থসহ।
      </p>

      <div className="q-layer-toggles" role="group" aria-label="যা দেখতে চান">
        <button
          type="button"
          className={`q-layer-chip ${showAr ? 'active' : ''}`}
          aria-pressed={showAr}
          onClick={() => setShowAr(!showAr)}
        >
          আরবি
        </button>
        <button
          type="button"
          className={`q-layer-chip ${showTr ? 'active' : ''}`}
          aria-pressed={showTr}
          onClick={() => setShowTr(!showTr)}
        >
          উচ্চারণ
        </button>
        <button
          type="button"
          className={`q-layer-chip ${showBn ? 'active' : ''}`}
          aria-pressed={showBn}
          onClick={() => setShowBn(!showBn)}
        >
          অর্থ
        </button>
      </div>

      <div className="nd-playall">
        <button type="button" className="btn-primary" onClick={togglePlayAll}>
          {playing || paused ? 'থামুন' : 'সব শুনুন — ধাপে ধাপে'}
        </button>
        {playing && (
          <button type="button" className="btn-ghost" onClick={togglePause}>
            {paused ? 'আবার শুনুন' : 'বিরতি'}
          </button>
        )}
      </div>
      {playAll && playing && (
        <p className="muted" style={{ textAlign: 'center' }}>
          বাজছে: {NAMAZ_DUAS.find((d) => d.id === playing.itemId)?.name ?? ''}
        </p>
      )}
      {audioError && (
        <p className="muted" style={{ textAlign: 'center' }}>
          অডিও পাওয়া যায়নি — ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।
        </p>
      )}
      <p className="muted" style={{ textAlign: 'center' }}>
        শুনতে ইন্টারনেট লাগবে · কণ্ঠ: মিশারী আলাফাসী (কুরআনের অংশ) ও হিসনুল মুসলিম
      </p>

      {NAMAZ_DUA_GROUPS.map((g) => (
        <section key={g.key} aria-label={g.title}>
          <h2 className="nd-group-title">{g.title}</h2>
          {NAMAZ_DUAS.filter((d) => d.group === g.key).map((d) => (
            <article
              key={d.id}
              className={`card nd-card ${isItemPlaying(d) ? 'nd-playing' : ''}`}
            >
              <div className="nd-head">
                <span className="nd-step bn-num">{toBanglaDigits(String(d.step))}</span>
                <div className="nd-head-text">
                  <h3 className="nd-name">{d.name}</h3>
                  <p className="nd-when">{d.when}</p>
                </div>
                {d.repeat && <span className="nd-repeat">{d.repeat}</span>}
              </div>

              {d.lines.map((line, i) => (
                <div
                  key={i}
                  className={`nd-line ${playing?.itemId === d.id && playing?.line === i ? 'nd-line-playing' : ''}`}
                >
                  {line.label && <p className="nd-line-label">{line.label}</p>}
                  {showAr && (
                    <p className="q-ar" dir="rtl" lang="ar">
                      {line.arabic}
                    </p>
                  )}
                  {showTr && (
                    <p className="q-tr">
                      <span className="q-tr-label">উচ্চারণ</span> {line.translitBn}
                    </p>
                  )}
                  {showBn && <p className="q-bn">{line.meaningBn}</p>}
                </div>
              ))}

              <div className="nd-foot">
                <span className="nd-source">{d.source}</span>
                {hasAudio(d) && (
                  <button
                    type="button"
                    className="btn-ghost nd-play-btn"
                    onClick={() => {
                      if (isItemPlaying(d)) togglePause()
                      else playItem(d)
                    }}
                  >
                    {isItemPlaying(d) ? (paused ? 'আবার শুনুন' : 'বিরতি') : 'শুনুন'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </section>
      ))}

      <p className="muted" style={{ textAlign: 'center' }}>
        আরবি: হিসনুল মুসলিম ও Tanzil.net থেকে হুবহু · অনুবাদ: মুহিউদ্দিন খান
        (কুরআনের অংশ) · বাংলা উচ্চারণ ছাপা বইয়ের মানের — একবার মিলিয়ে দেখবেন
      </p>
    </div>
  )
}
