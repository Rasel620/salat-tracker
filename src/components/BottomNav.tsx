import Icon from './Icon'

export type Tab = 'namaz' | 'amol' | 'stats' | 'dua'

interface Props {
  tab: Tab
  onChange: (tab: Tab) => void
}

const ITEMS: { key: Tab; label: string; icon: string }[] = [
  { key: 'namaz', label: 'নামাজ', icon: 'mosque' },
  { key: 'amol', label: 'আমল', icon: 'book-open' },
  { key: 'stats', label: 'পরিসংখ্যান', icon: 'chart' },
  { key: 'dua', label: 'দোয়া', icon: 'hands-dua' },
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
          <span className="nav-icon" aria-hidden>
            <Icon name={item.icon} size={22} />
          </span>
          <span className="nav-label">{item.label}</span>
        </button>
      ))}
    </nav>
  )
}
