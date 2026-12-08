import ReminderSettings from '../components/ReminderSettings'
import type { ReminderSettings as ReminderSettingsType } from '../lib/storage'

interface Props {
  reminders: ReminderSettingsType
  onChangeReminders: (s: ReminderSettingsType) => void
}

export default function RemindersPage({ reminders, onChangeReminders }: Props) {
  return (
    <div className="page-stack">
      <ReminderSettings reminders={reminders} onChangeReminders={onChangeReminders} />
    </div>
  )
}
