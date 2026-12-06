import { useCallback, useEffect, useState } from 'react'
import Hero from './components/Hero'
import PrayerCard from './components/PrayerCard'
import JamaatSettings from './components/JamaatSettings'
import LocationPicker from './components/LocationPicker'
import Qibla from './components/Qibla'
import BottomNav, { type Tab } from './components/BottomNav'
import AmolTab from './components/AmolTab'
import StatsTab from './components/StatsTab'
import DuaLibrary from './components/DuaLibrary'
import { fetchPrayerTimes, lastThirdStart, resolveJamaatTimes } from './lib/prayerApi'
import { dateKey, formatTime12, getDay, getJamaatTimes, getLocation, getTheme, saveDay, saveJamaatTimes, saveLocation, saveTheme } from './lib/storage'
import type { DayLog, JamaatTimes, LocationSetting, PrayerKey, PrayerStatus, PrayerTimes } from './lib/types'
import { DEFAULT_JAMAAT_TIMES } from './lib/types'
import type { Theme } from './lib/storage'

export default function App() {
  const [tab, setTab] = useState<Tab>('namaz')
  const [times, setTimes] = useState<PrayerTimes | null>(null)
  const [location, setLocation] = useState<LocationSetting>(() => getLocation())
  const [showPicker, setShowPicker] = useState(false)
  const [today, setToday] = useState<DayLog>(() => getDay(dateKey()))
  const [jamaatTimes, setJamaatTimes] = useState<JamaatTimes>(() => getJamaatTimes())
  const [theme, setTheme] = useState<Theme>(() => getTheme())
  const jamaatResolved = resolveJamaatTimes(times, jamaatTimes)
  // Effective dark mode: 'system' follows the OS. (The stored theme alone
  // is not enough — with theme='system' on a dark phone the old toggle
  // compared against 'dark' and the first tap was a no-op.)
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches)

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme', isDark ? 'dark' : 'light')
  }, [isDark])

  // Re-render every 30s so "current waqt" / missed hints / countdowns
  // update when a waqt boundary passes while the app is open, and roll
  // the log over to the new day at midnight. A tick state is required:
  // returning the same `today` object from the updater makes React bail
  // out without re-rendering, so PrayerCard's hints went stale.
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((t) => t + 1)
      const k = dateKey()
      setToday((prev) => (prev.date === k ? prev : getDay(k)))
    }, 30000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchPrayerTimes(location).then((t) => {
      if (!cancelled) setTimes(t)
    })
    return () => {
      cancelled = true
    }
  }, [location])

  const changeLocation = useCallback((loc: LocationSetting) => {
    saveLocation(loc)
    setLocation(loc)
    setShowPicker(false)
  }, [])

  const doneCount = (Object.values(today.prayers) as PrayerStatus[]).filter(
    (s) => s === 'jamaat' || s === 'eka',
  ).length

  const changePrayer = (key: PrayerKey, status: PrayerStatus) => {
    const next = { ...today, prayers: { ...today.prayers, [key]: status } }
    setToday(next)
    saveDay(next)
  }

  const changeLog = (next: DayLog) => {
    setToday(next)
    saveDay(next)
  }

  const changeJamaat = (key: PrayerKey, value: string) => {
    // A cleared time input reports '' — for every prayer except Maghrib
    // (where '' means "auto") that would be stored as 00:00 and break the
    // next-jamaat countdown, so ignore it and keep the previous time.
    if (value === '' && key !== 'maghrib') return
    const next = { ...jamaatTimes, [key]: value }
    setJamaatTimes(next)
    saveJamaatTimes(next)
  }

  const resetJamaat = () => {
    setJamaatTimes(DEFAULT_JAMAAT_TIMES)
    saveJamaatTimes(DEFAULT_JAMAAT_TIMES)
  }

  const toggleTheme = () => {
    const next: Theme = isDark ? 'light' : 'dark'
    setTheme(next)
    saveTheme(next)
  }

  const lastThird = times ? lastThirdStart(times.maghrib, times.fajr) : null

  return (
    <div className="app">
      <Hero
        times={times}
        jamaat={jamaatResolved}
        locationLabel={location.label}
        doneCount={doneCount}
        onPickLocation={() => setShowPicker(true)}
        theme={isDark ? 'dark' : 'light'}
        onToggleTheme={toggleTheme}
      />

      <main className="content">
        {tab === 'namaz' && (
          <>
            <PrayerCard times={times} jamaat={jamaatResolved} jamaatRaw={jamaatTimes} status={today.prayers} onChange={changePrayer} onChangeJamaat={changeJamaat} />
            <JamaatSettings jamaat={jamaatTimes} maghribAuto={jamaatResolved.maghrib} onChange={changeJamaat} onReset={resetJamaat} />
            <section className="card">
              <h2>🌙 তাহাজ্জুদ ও বিতর</h2>
              <p className="muted">
                রাতের শেষ তৃতীয়াংশ শুরু {lastThird ? formatTime12(lastThird) : '…'} — এই সময়ে
                তাহাজ্জুদ পড়া সবচেয়ে ফজিলতপূর্ণ।
              </p>
              <p className="muted toggle-hint">পড়ে থাকলে বোতামে ট্যাপ করুন।</p>
              <div className="toggle-row">
                <button type="button" className={`toggle-btn ${today.tahajjud ? 'on' : ''}`} aria-pressed={today.tahajjud} onClick={() => changeLog({ ...today, tahajjud: !today.tahajjud })}>
                  {today.tahajjud ? (
                    <>
                      <span className="toggle-state">আবার ট্যাপ করলে উঠে যাবে</span>
                      <span className="toggle-action">✓ তাহাজ্জুদ পড়া হয়েছে</span>
                    </>
                  ) : (
                    <>
                      <span className="toggle-state">পড়া হয়নি</span>
                      <span className="toggle-action">○ 🌙 তাহাজ্জুদ পড়েছি</span>
                    </>
                  )}
                </button>
                <button type="button" className={`toggle-btn ${today.witr ? 'on' : ''}`} aria-pressed={today.witr} onClick={() => changeLog({ ...today, witr: !today.witr })}>
                  {today.witr ? (
                    <>
                      <span className="toggle-state">আবার ট্যাপ করলে উঠে যাবে</span>
                      <span className="toggle-action">✓ বিতর পড়া হয়েছে</span>
                    </>
                  ) : (
                    <>
                      <span className="toggle-state">পড়া হয়নি</span>
                      <span className="toggle-action">○ বিতর পড়েছি</span>
                    </>
                  )}
                </button>
              </div>
              {today.tahajjud && (
                <label className="field">
                  তাহাজ্জুদের রাকাত
                  <input type="number" min={0} max={12} value={today.tahajjudRakat} onChange={(e) => changeLog({ ...today, tahajjudRakat: Math.min(12, Math.max(0, Number(e.target.value) || 0)) })} />
                </label>
              )}
            </section>
            <Qibla location={location} />
          </>
        )}
        {tab === 'amol' && <AmolTab log={today} onChange={changeLog} />}
        {tab === 'stats' && <StatsTab />}
        {tab === 'dua' && <DuaLibrary />}
        <p className="footer">নামাজের সময়: Aladhan API · কোনো বিজ্ঞাপন নেই, তথ্য শুধু আপনার ডিভাইসেই থাকে</p>
      </main>

      <BottomNav tab={tab} onChange={setTab} />
      {showPicker && <LocationPicker current={location} onSave={changeLocation} onClose={() => setShowPicker(false)} />}
    </div>
  )
}
