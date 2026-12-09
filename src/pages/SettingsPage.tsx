import type { ReminderSettings as ReminderSettingsType, Theme } from '../lib/storage'
import Icon from '../components/Icon'
import ReminderSettings from '../components/ReminderSettings'
import BackupRestore from '../components/BackupRestore'

interface Props {
  reminders: ReminderSettingsType
  onChangeReminders: (s: ReminderSettingsType) => void
  themeLabel: string
  onToggleTheme: () => void
  theme: Theme
  onSetTheme: (t: Theme) => void
  locationLabel: string
  onPickLocation: () => void
}

export default function SettingsPage({
  reminders,
  onChangeReminders,
  themeLabel,
  onToggleTheme,
  theme,
  onSetTheme,
  locationLabel,
  onPickLocation,
}: Props) {
  return (
    <div className="page-stack">
      <ReminderSettings reminders={reminders} onChangeReminders={onChangeReminders} />

      <section className="card">
        <h2 className="h2-icon"><Icon name="palette" size={20} /> থিম ও লোকেশন</h2>
        <div className="setting-row">
          <span>বর্তমান থিম: <strong>{themeLabel}</strong></span>
          <button type="button" className="btn-mini" onClick={onToggleTheme}>বদলান</button>
        </div>
        <div className="chip-row" role="group" aria-label="থিম বেছে নিন">
          {(['system', 'light', 'dark'] as Theme[]).map((t) => (
            <button
              key={t}
              type="button"
              className={`cat-chip ${theme === t ? 'active' : ''}`}
              aria-pressed={theme === t}
              onClick={() => onSetTheme(t)}
            >
              <Icon name={t === 'system' ? 'smartphone' : t === 'light' ? 'sun' : 'moon'} size={15} />
              {t === 'system' ? 'স্বয়ংক্রিয়' : t === 'light' ? 'লাইট' : 'ডার্ক'}
            </button>
          ))}
        </div>
        <div className="setting-row" style={{ marginTop: 12 }}>
          <span>লোকেশন: <strong>{locationLabel}</strong></span>
          <button type="button" className="btn-mini" onClick={onPickLocation}>বদলান</button>
        </div>
      </section>

      <BackupRestore />
    </div>
  )
}
