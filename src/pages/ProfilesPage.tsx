import { useState } from 'react'
import type { PrayerKey, PrayerTimes } from '../lib/types'
import { resolveJamaatTimes } from '../lib/prayerApi'
import type { ProfilesState } from '../lib/storage'
import JamaatSettings from '../components/JamaatSettings'
import Icon from '../components/Icon'

interface Props {
  state: ProfilesState
  times: PrayerTimes | null
  onSwitch: (id: string) => void
  onChangeTimes: (id: string, key: PrayerKey, value: string) => void
  onAdd: (name: string) => string
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
  onResetTimes: (id: string) => void
}

/**
 * মসজিদ প্রোফাইল — each mosque keeps its own jamaat times. Switching the
 * active profile is one tap; editing below changes the selected
 * profile's times (TimePicker12 via JamaatSettings).
 */
export default function ProfilesPage({
  state,
  times,
  onSwitch,
  onChangeTimes,
  onAdd,
  onRename,
  onDelete,
  onResetTimes,
}: Props) {
  const [selectedId, setSelectedId] = useState(state.activeId)
  const [newName, setNewName] = useState('')
  const selected = state.list.find((p) => p.id === selectedId) ?? state.list[0]
  const [renameText, setRenameText] = useState<string | null>(null)

  const maghribAuto = resolveJamaatTimes(times, selected.times).maghrib

  const addProfile = () => {
    const name = newName.trim()
    if (!name) return
    const id = onAdd(name)
    setNewName('')
    setSelectedId(id)
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h2 className="h2-icon"><Icon name="mosque" size={20} /> আমার মসজিদসমূহ</h2>
        <p className="muted">
          প্রতিটি মসজিদের জামাতের সময় আলাদা করে রাখুন — বাসা বদলালে বা অফিসের মসজিদে
          গেলে এক ট্যাপে প্রোফাইল বদলালেই সঠিক সময় চালু হবে।
        </p>
        <div className="profile-list">
          {state.list.map((p) => {
            const isActive = p.id === state.activeId
            const isSelected = p.id === selected.id
            return (
              <div key={p.id} className={`profile-row ${isSelected ? 'selected' : ''}`}>
                <button
                  type="button"
                  className="profile-main"
                  onClick={() => setSelectedId(p.id)}
                  aria-label={`${p.name} প্রোফাইল সম্পাদনা করুন`}
                >
                  <span className="profile-name"><Icon name="mosque" size={20} /> {p.name}</span>
                  <span className="profile-sub">{isSelected ? 'সম্পাদনা হচ্ছে' : 'সময় দেখতে ট্যাপ করুন'}</span>
                </button>
                {isActive ? (
                  <span className="profile-active-badge"><Icon name="check" size={14} /> সক্রিয়</span>
                ) : (
                  <button type="button" className="btn-mini" onClick={() => onSwitch(p.id)}>
                    সক্রিয় করুন
                  </button>
                )}
              </div>
            )
          })}
        </div>

        <h3>নতুন প্রোফাইল</h3>
        <div className="custom-row">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="মসজিদের নাম, যেমন: অফিসের মসজিদ"
            aria-label="নতুন মসজিদের নাম"
          />
          <button type="button" className="btn-primary" disabled={!newName.trim()} onClick={addProfile}>
            যোগ করুন
          </button>
        </div>
        <p className="muted" style={{ marginTop: 8 }}>
          নতুন প্রোফাইলে বর্তমান সক্রিয় প্রোফাইলের সময়গুলো কপি হয়ে আসবে — তারপর নিচে বদলে নিন।
        </p>
      </section>

      <section className="card">
        <h2>নাম বদলান · {selected.name}</h2>
        <div className="custom-row">
          <input
            value={renameText ?? selected.name}
            onChange={(e) => setRenameText(e.target.value)}
            aria-label="প্রোফাইলের নাম"
          />
          <button
            type="button"
            className="btn-primary"
            disabled={!((renameText ?? selected.name).trim())}
            onClick={() => {
              const name = (renameText ?? selected.name).trim()
              if (name) onRename(selected.id, name)
              setRenameText(null)
            }}
          >
            সংরক্ষণ
          </button>
        </div>
        {state.list.length > 1 && (
          <button
            type="button"
            className="btn-ghost danger-ghost"
            onClick={() => {
              if (window.confirm(`"${selected.name}" প্রোফাইল মুছে ফেলবেন? ওই মসজিদের জামাতের সময়গুলো হারিয়ে যাবে।`)) {
                onDelete(selected.id)
                setSelectedId(state.activeId === selected.id ? (state.list.find((p) => p.id !== selected.id)?.id ?? state.list[0].id) : state.activeId)
              }
            }}
          >
            <Icon name="trash" size={16} /> এই প্রোফাইল মুছে ফেলুন
          </button>
        )}
      </section>

      <JamaatSettings
        title={`জামাতের সময় · ${selected.name}`}
        jamaat={selected.times}
        maghribAuto={maghribAuto}
        onChange={(key, value) => onChangeTimes(selected.id, key, value)}
        onReset={() => onResetTimes(selected.id)}
      />
    </div>
  )
}
