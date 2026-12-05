export type Tab = 'namaz' | 'amol' | 'stats' | 'dua'

interface Props {
  tab: Tab
  onChange: (tab: Tab) => void
}

const ITEMS: { key: Tab; label: string; icon: string }[] = [
  { key: 'namaz', label: 'নামাজ', icon: '🕌' },
  { key: 'amol', label: 'আমল', icon: '📖' },
  { key: 'stats', label: 'পরিসংখ্যান', icon: '📊' },
  { key: 'dua', label: 'দোয়া', icon: '🤲' },
]

export default function BottomNav({ tab, onChange }: Props) {
  return (
    <nav className="bottom-nav">
      {ITEMS.map((item) => (
        <button
          key={item.key}
          type="button"
          className={`nav-btn ${tab === item.key ? 'active' : ''}`}
          onClick={() => onChange(item.key)}
          aria-current={tab === item.key ? 'page' : undefined}
        >
          <span className="nav-icon" aria-hidden>{item.icon}</span>
          <span className="nav-label">{item.label}</span>
        </button>
      ))}
    </nav>
  )
}
