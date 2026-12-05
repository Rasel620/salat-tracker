import { useCallback, useEffect, useState } from 'react'
import Hero from './components/Hero'
import PrayerCard from './components/PrayerCard'
import JamaatSettings from './components/JamaatSettings'
import LocationPicker from './components/LocationPicker'
import BottomNav, { type Tab } from './components/BottomNav'
import AmolTab from './components/AmolTab'
import StatsTab from './components/StatsTab'
import DuaLibrary from './components/DuaLibrary'
import { fetchPrayerTimes, resolveJamaatTimes } from './lib/prayerApi'
import { dateKey, getDay, getJamaatTimes, getLocation, saveDay, saveJamaatTimes, saveLocation } from './lib/storage'
import type { DayLog, JamaatTimes, LocationSetting, PrayerKey, PrayerStatus, PrayerTimes } from './lib/types'
import { DEFAULT_JAMAAT_TIMES } from './lib/types'

export default function App() {
  const [tab, setTab] = useState<Tab>('namaz')
  const [times, setTimes] = useState<PrayerTimes | null>(null)
  const [location, setLocation] = useState<LocationSetting>(() => getLocation())
  const [showPicker, setShowPicker] = useState(false)
  const [today, setToday] = useState<DayLog>(() => getDay(dateKey()))
  const [jamaatTimes, setJamaatTimes] = useState<JamaatTimes>(() => getJamaatTimes())
  // Maghrib auto-follows waqt +5 min unless the user set a custom time.
  const jamaatResolved = resolveJamaatTimes(times, jamaatTimes)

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
    const next = { ...jamaatTimes, [key]: value }
    setJamaatTimes(next)
    saveJamaatTimes(next)
  }

  const resetJamaat = () => {
    setJamaatTimes(DEFAULT_JAMAAT_TIMES)
    saveJamaatTimes(DEFAULT_JAMAAT_TIMES)
  }

  return (
    <div className="app">
      <Hero times={times} jamaat={jamaatResolved} locationLabel={location.label} doneCount={doneCount} onPickLocation={() => setShowPicker(true)} />

      <main className="content">
        {tab === 'namaz' && (
          <>
            <PrayerCard times={times} jamaat={jamaatResolved} jamaatRaw={jamaatTimes} status={today.prayers} onChange={changePrayer} onChangeJamaat={changeJamaat} />
            <JamaatSettings jamaat={jamaatTimes} onChange={changeJamaat} onReset={resetJamaat} />
            <section className="card">
              <h2>তাহাজ্জুদ ও বিতর</h2>
              <div className="toggle-row">
                <button type="button" className={`toggle-btn ${today.tahajjud ? 'on' : ''}`} onClick={() => changeLog({ ...today, tahajjud: !today.tahajjud })}>
                  🌙 তাহাজ্জুদ {today.tahajjud ? 'পড়েছি' : 'পড়িনি'}
                </button>
                <button type="button" className={`toggle-btn ${today.witr ? 'on' : ''}`} onClick={() => changeLog({ ...today, witr: !today.witr })}>
                  বিতর {today.witr ? 'পড়েছি' : 'পড়িনি'}
                </button>
              </div>
              {today.tahajjud && (
                <label className="field">
                  তাহাজ্জুদের রাকাত
                  <input type="number" min={0} max={12} value={today.tahajjudRakat} onChange={(e) => changeLog({ ...today, tahajjudRakat: Number(e.target.value) || 0 })} />
                </label>
              )}
            </section>
          </>
        )}
        {tab === 'amol' && <AmolTab log={today} onChange={changeLog} />}
        {tab === 'stats' && <StatsTab />}
        {tab === 'dua' && <DuaLibrary />}
        <p className="footer">নামাজের সময়: Aladhan API · তথ্য শুধু আপনার ডিভাইসেই সংরক্ষিত হয়</p>
      </main>

      <BottomNav tab={tab} onChange={setTab} />
      {showPicker && <LocationPicker current={location} onSave={changeLocation} onClose={() => setShowPicker(false)} />}
    </div>
  )
}
