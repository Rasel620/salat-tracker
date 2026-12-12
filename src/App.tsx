import { useCallback, useEffect, useRef, useState } from 'react'
import Hero from './components/Hero'
import PrayerCard from './components/PrayerCard'
import JamaatSettings from './components/JamaatSettings'
import LocationPicker from './components/LocationPicker'
import QiblaQuickRow from './components/QiblaQuickRow'
import BottomNav, { type Tab } from './components/BottomNav'
import AmolTab from './components/AmolTab'
import StatsTab from './components/StatsTab'
import DuaLibrary from './components/DuaLibrary'
import Icon from './components/Icon'
import HamburgerMenu, { PAGE_TITLES, type Page } from './components/HamburgerMenu'
import QazaPage from './pages/QazaPage'
import RamadanPage from './pages/RamadanPage'
import FridayPage from './pages/FridayPage'
import CalendarPage from './pages/CalendarPage'
import MosquesPage from './pages/MosquesPage'
import NamesPage from './pages/NamesPage'
import ProfilesPage from './pages/ProfilesPage'
import SettingsPage from './pages/SettingsPage'
import QuranPage from './pages/QuranPage'
import NamazDuasPage from './pages/NamazDuasPage'
import RakatsPage from './pages/RakatsPage'
import HadithPage from './pages/HadithPage'
import ZakatPage from './pages/ZakatPage'
import HijriCalendarPage from './pages/HijriCalendarPage'
import QuizPage from './pages/QuizPage'
import HajjPage from './pages/HajjPage'
import QiblaPage from './pages/QiblaPage'
import JamaatPage from './pages/JamaatPage'
import RemindersPage from './pages/RemindersPage'
import BackupPage from './pages/BackupPage'
import FeaturesPage from './pages/FeaturesPage'
import type { NavTarget } from './lib/nav'
import { fetchPrayerTimesLive, lastThirdStart, resolveJamaatTimes, toMinutes } from './lib/prayerApi'
import { resolveGpsName } from './lib/geocode'
import { useReminders } from './lib/reminders'
import {
  activeProfile,
  dateKey,
  formatTime12,
  getCachedTimes,
  getDay,
  getLocation,
  getProfilesState,
  getReminderSettings,
  getTheme,
  locationKey,
  saveCachedTimes,
  saveDay,
  saveLocation,
  saveProfilesState,
  saveReminderSettings,
  saveTheme,
  type ProfilesState,
  type ReminderSettings,
} from './lib/storage'
import type { DayLog, JamaatTimes, LocationSetting, PrayerKey, PrayerStatus, PrayerTimes } from './lib/types'
import { DEFAULT_JAMAAT_TIMES } from './lib/types'
import type { Theme } from './lib/storage'

export default function App() {
  const [tab, setTab] = useState<Tab>('namaz')
  const [page, setPage] = useState<Page>('home')
  const [menuOpen, setMenuOpen] = useState(false)
  // First paint comes from the last cached times for this location, so
  // launch never shows bare dashes on a dark background while the fresh
  // fetch runs. No cache at all → the loading card (Hero + PrayerCard).
  const [times, setTimes] = useState<PrayerTimes | null>(
    () => getCachedTimes(locationKey(getLocation()))?.times ?? null,
  )
  /** Fresh fetch in flight (cached times already on screen). */
  const [refreshing, setRefreshing] = useState(false)
  /** Fresh fetch failed while cached times are on screen — gentle retry. */
  const [refreshFailed, setRefreshFailed] = useState(false)
  /** Fresh fetch failed with no times at all — loading card + retry. */
  const [loadFailed, setLoadFailed] = useState(false)
  /** Bumped by the retry buttons to re-run the fetch effect. */
  const [retryTick, setRetryTick] = useState(0)
  const [location, setLocation] = useState<LocationSetting>(() => getLocation())
  const [showPicker, setShowPicker] = useState(false)
  const [today, setToday] = useState<DayLog>(() => getDay(dateKey()))
  const [profiles, setProfiles] = useState<ProfilesState>(() => getProfilesState())
  const [reminders, setReminders] = useState<ReminderSettings>(() => getReminderSettings())
  const [theme, setTheme] = useState<Theme>(() => getTheme())

  const profile = activeProfile(profiles)
  const jamaatTimes: JamaatTimes = profile.times
  const jamaatResolved = resolveJamaatTimes(times, jamaatTimes)

  // Day/night is the app's own rhythm, not a separate theme: night is
  // Maghrib → sunrise, so Fajr at 4:40am is night and never flashes
  // white. The stored theme is only an explicit override — 'system'
  // (default) means automatic by the sun, 'light'/'dark' force day/night.
  // Before times load, fall back to the hour (18:00–06:00 = night).
  const nowForTheme = new Date()
  const nowMinsTheme = nowForTheme.getHours() * 60 + nowForTheme.getMinutes()
  const isNightAuto = times
    ? nowMinsTheme >= toMinutes(times.maghrib) || nowMinsTheme < toMinutes(times.sunrise)
    : nowForTheme.getHours() >= 18 || nowForTheme.getHours() < 6
  const isDark =
    theme === 'dark' || (theme === 'system' && isNightAuto)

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

  // Prayer times: render the cached times for this location immediately,
  // then refresh from Aladhan in the background. A slow or failed fetch
  // never blanks the screen — cached times stay visible, and with no
  // cache at all the loading card (with retry) stays up instead of dashes.
  useEffect(() => {
    let cancelled = false
    const cached = getCachedTimes(locationKey(location))
    setTimes(cached ? cached.times : null)
    setLoadFailed(false)
    setRefreshFailed(false)
    setRefreshing(true)
    fetchPrayerTimesLive(location).then((t) => {
      if (cancelled) return
      setRefreshing(false)
      if (t) {
        setTimes(t)
        saveCachedTimes(locationKey(location), t)
      } else if (cached) {
        setRefreshFailed(true)
      } else {
        setLoadFailed(true)
      }
    })
    return () => {
      cancelled = true
    }
  }, [location, retryTick])

  // One-time backfill: a GPS location saved before reverse geocoding
  // existed has no resolved name (label "আমার লোকেশন" or a stale preset
  // name). Resolve it once for the stored coordinates and persist it, so
  // the hero chip shows the current location's real name without the user
  // having to re-tap GPS. Runs at most once per app start.
  const gpsBackfilled = useRef(false)
  useEffect(() => {
    if (gpsBackfilled.current) return
    if (location.kind !== 'gps' || location.latitude == null || location.longitude == null) return
    if (location.resolvedAt) return
    gpsBackfilled.current = true
    let cancelled = false
    resolveGpsName(location.latitude, location.longitude, location).then((resolved) => {
      if (cancelled) return
      const next: LocationSetting = { ...location, label: resolved.label, resolvedAt: resolved.resolvedAt }
      saveLocation(next)
      setLocation(next)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Waqt + jamaat reminders (web notifications while open; native local
  // notifications on Android). Uses the ACTIVE mosque profile's times.
  useReminders(times, jamaatResolved, reminders, today.date)

  const changeLocation = useCallback((loc: LocationSetting) => {
    saveLocation(loc)
    setLocation(loc)
    setShowPicker(false)
  }, [])

  /** Gentle retry for a failed times fetch (hero note / loading card). */
  const retryTimes = useCallback(() => setRetryTick((t) => t + 1), [])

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

  const updateProfiles = (next: ProfilesState) => {
    setProfiles(next)
    saveProfilesState(next)
  }

  /** Edit one jamaat time inside a profile (defaults to the active one). */
  const changeJamaatIn = (profileId: string, key: PrayerKey, value: string) => {
    // A cleared time input reports '' — for every prayer except Maghrib
    // (where '' means "auto") that would be stored as 00:00 and break the
    // next-jamaat countdown, so ignore it and keep the previous time.
    if (value === '' && key !== 'maghrib') return
    const next: ProfilesState = {
      ...profiles,
      list: profiles.list.map((p) =>
        p.id === profileId ? { ...p, times: { ...p.times, [key]: value } } : p,
      ),
    }
    updateProfiles(next)
  }

  const changeJamaat = (key: PrayerKey, value: string) => changeJamaatIn(profile.id, key, value)

  const resetJamaatIn = (profileId: string) => {
    updateProfiles({
      ...profiles,
      list: profiles.list.map((p) => (p.id === profileId ? { ...p, times: { ...DEFAULT_JAMAAT_TIMES } } : p)),
    })
  }

  const resetJamaat = () => resetJamaatIn(profile.id)

  const switchProfile = (id: string) => {
    if (profiles.list.some((p) => p.id === id)) updateProfiles({ ...profiles, activeId: id })
  }

  const addProfile = (name: string): string => {
    const id = `mosque-${Date.now().toString(36)}`
    updateProfiles({
      ...profiles,
      list: [...profiles.list, { id, name, times: { ...profile.times } }],
    })
    return id
  }

  const renameProfile = (id: string, name: string) => {
    updateProfiles({
      ...profiles,
      list: profiles.list.map((p) => (p.id === id ? { ...p, name } : p)),
    })
  }

  const deleteProfile = (id: string) => {
    if (profiles.list.length <= 1) return
    const list = profiles.list.filter((p) => p.id !== id)
    updateProfiles({
      list,
      activeId: profiles.activeId === id ? list[0].id : profiles.activeId,
    })
  }

  const changeReminders = (next: ReminderSettings) => {
    setReminders(next)
    saveReminderSettings(next)
  }

  const toggleTheme = () => {
    const next: Theme = isDark ? 'light' : 'dark'
    setTheme(next)
    saveTheme(next)
  }

  const setThemeChoice = (t: Theme) => {
    setTheme(t)
    saveTheme(t)
  }

  const navigate = (p: Page) => {
    setPage(p)
    // কুরআন এখন নিচের ট্যাবেও আছে — পাতা বদলালে ট্যাবের চিহ্নটাও
    // সঙ্গে সঙ্গে বদলাতে হবে, নইলে ভুল ট্যাব জ্বলে থাকবে।
    if (p === 'quran') setTab('quran')
    if (p === 'home' && tab === 'quran') setTab('namaz')
    setMenuOpen(false)
    // Drawer/page change must be visible at once: scroll to the top of
    // the new page, otherwise the user sees the same hero and thinks
    // nothing happened.
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const changeTab = (t: Tab) => {
    setTab(t)
    // কুরআন ট্যাব চাপলে কুরআন পাতা খুলবে, হোমের ভেতরের ট্যাব নয়।
    setPage(t === 'quran' ? 'quran' : 'home')
    // Same for bottom tabs — including tapping the already-active tab,
    // which now acts as "back to top" for that tab.
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /** Drawer / Features-page navigation: a sub-page, or one of the 5
   *  bottom tabs (e.g. দোয়া lives on a tab, not a page). */
  const navigateTarget = (t: NavTarget) => {
    if ('tab' in t) changeTab(t.tab)
    else navigate(t.page)
  }

  const lastThird = times ? lastThirdStart(times.maghrib, times.fajr) : null

  return (
    <div className="app">
      {page === 'home' ? (
        <Hero
          times={times}
          locationLabel={location.label}
          doneCount={doneCount}
          onPickLocation={() => setShowPicker(true)}
          theme={isDark ? 'dark' : 'light'}
          onToggleTheme={toggleTheme}
          onOpenMenu={() => setMenuOpen(true)}
          refreshing={refreshing}
          refreshFailed={refreshFailed}
          loadFailed={loadFailed}
          onRetry={retryTimes}
        />
      ) : (
        <header className="page-head">
          <button type="button" className="page-back" onClick={() => navigate('home')}>
            <Icon name="arrow-left" size={16} /> ফিরুন
          </button>
          <span className="page-title">{PAGE_TITLES[page]}</span>
          <button type="button" className="page-menu-btn" onClick={() => setMenuOpen(true)} aria-label="মেনু খুলুন">
            <Icon name="menu" size={20} />
          </button>
        </header>
      )}

      <main className="content">
        {page === 'home' && (
          <>
            {tab === 'namaz' && (
              <>
                <PrayerCard times={times} jamaat={jamaatResolved} status={today.prayers} onChange={changePrayer} loadFailed={loadFailed} onRetry={retryTimes} />
                <QiblaQuickRow location={location} doneCount={doneCount} onOpen={() => navigate('qibla')} />
                <JamaatSettings
                  jamaat={jamaatTimes}
                  maghribAuto={jamaatResolved.maghrib}
                  waqt={times}
                  onChange={changeJamaat}
                  onReset={resetJamaat}
                  profiles={profiles.list}
                  activeProfileId={profiles.activeId}
                  onSwitchProfile={switchProfile}
                  collapsible
                />
                <section className="card tahajjud-card">
                  <div className="tahajjud-head">
                    <h2 className="h2-icon"><Icon name="moon" size={20} /> তাহাজ্জুদ ও বিতর</h2>
                    <span className="tahajjud-third">
                      শেষ তৃতীয়াংশ শুরু {lastThird ? formatTime12(lastThird) : '…'}
                    </span>
                  </div>
                  <div className="toggle-row">
                    <button type="button" className={`toggle-btn ${today.tahajjud ? 'on' : ''}`} aria-pressed={today.tahajjud} onClick={() => changeLog({ ...today, tahajjud: !today.tahajjud })}>
                      {today.tahajjud ? (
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
                    <button type="button" className={`toggle-btn ${today.witr ? 'on' : ''}`} aria-pressed={today.witr} onClick={() => changeLog({ ...today, witr: !today.witr })}>
                      {today.witr ? (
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
                  {today.tahajjud && (
                    <label className="field">
                      তাহাজ্জুদের রাকাত
                      <input type="number" min={0} max={12} value={today.tahajjudRakat ?? 0} onChange={(e) => changeLog({ ...today, tahajjudRakat: Math.min(12, Math.max(0, Number(e.target.value) || 0)) })} />
                    </label>
                  )}
                </section>
              </>
            )}
            {tab === 'amol' && <AmolTab log={today} onChange={changeLog} />}
            {tab === 'stats' && <StatsTab />}
            {tab === 'dua' && <DuaLibrary />}
          </>
        )}

        {page === 'quran' && <QuranPage />}
        {page === 'namaz-duas' && <NamazDuasPage />}
        {page === 'rakats' && <RakatsPage />}
        {page === 'hadith' && <HadithPage />}
        {page === 'zakat' && <ZakatPage />}
        {page === 'hijri' && <HijriCalendarPage />}
        {page === 'quiz' && <QuizPage />}
        {page === 'hajj' && <HajjPage />}
        {page === 'qibla' && <QiblaPage location={location} />}
        {page === 'jamaat' && (
          <JamaatPage
            jamaat={jamaatTimes}
            maghribAuto={jamaatResolved.maghrib}
            waqt={times}
            onChange={changeJamaat}
            onReset={resetJamaat}
            profiles={profiles.list}
            activeProfileId={profiles.activeId}
            onSwitchProfile={switchProfile}
          />
        )}
        {page === 'reminders' && <RemindersPage reminders={reminders} onChangeReminders={changeReminders} />}
        {page === 'backup' && <BackupPage />}
        {page === 'features' && <FeaturesPage onNavigate={navigateTarget} />}
        {page === 'qaza' && <QazaPage />}
        {page === 'ramadan' && <RamadanPage times={times} />}
        {page === 'friday' && <FridayPage times={times} />}
        {page === 'calendar' && <CalendarPage location={location} />}
        {page === 'mosques' && <MosquesPage location={location} />}
        {page === 'names' && <NamesPage />}
        {page === 'profiles' && (
          <ProfilesPage
            state={profiles}
            times={times}
            onSwitch={switchProfile}
            onChangeTimes={changeJamaatIn}
            onAdd={addProfile}
            onRename={renameProfile}
            onDelete={deleteProfile}
            onResetTimes={resetJamaatIn}
          />
        )}
        {page === 'settings' && (
          <SettingsPage
            reminders={reminders}
            onChangeReminders={changeReminders}
            themeLabel={theme === 'system' ? 'স্বয়ংক্রিয় (দিন-রাত)' : isDark ? 'ডার্ক' : 'লাইট'}
            onToggleTheme={toggleTheme}
            theme={theme}
            onSetTheme={setThemeChoice}
            locationLabel={location.label}
            onPickLocation={() => setShowPicker(true)}
          />
        )}

      </main>

      <BottomNav tab={tab} onChange={changeTab} />
      <HamburgerMenu
        open={menuOpen}
        page={page}
        tab={tab}
        activeProfileName={profile.name}
        onClose={() => setMenuOpen(false)}
        onNavigate={navigateTarget}
      />
      {showPicker && <LocationPicker current={location} onSave={changeLocation} onClose={() => setShowPicker(false)} />}
    </div>
  )
}
