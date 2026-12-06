import Icon from './Icon'
import GeoDivider from './GeoDivider'

export type Page =
  | 'home'
  | 'profiles'
  | 'qaza'
  | 'ramadan'
  | 'friday'
  | 'calendar'
  | 'mosques'
  | 'names'
  | 'settings'

export const PAGE_TITLES: Record<Exclude<Page, 'home'>, string> = {
  profiles: 'মসজিদ প্রোফাইল',
  qaza: 'কাজা ট্র্যাকার',
  ramadan: 'রমজান',
  friday: 'শুক্রবার',
  calendar: 'মাসিক ক্যালেন্ডার',
  mosques: 'কাছের মসজিদ',
  names: 'আল্লাহর ৯৯ নাম',
  settings: 'সেটিংস',
}

interface Props {
  open: boolean
  page: Page
  activeProfileName: string
  onClose: () => void
  onNavigate: (page: Page) => void
}

const ITEMS: { key: Page; icon: string; label: string; desc: string }[] = [
  { key: 'home', icon: 'home', label: 'হোম', desc: 'আজকের নামাজ ও সময়' },
  { key: 'qaza', icon: 'clock', label: 'কাজা ট্র্যাকার', desc: 'ছুটে যাওয়া নামাজের হিসাব ও প্ল্যান' },
  { key: 'ramadan', icon: 'moon', label: 'রমজান', desc: 'সেহরি, ইফতার, রোজা ও তারাবি' },
  { key: 'friday', icon: 'tasbih', label: 'শুক্রবার', desc: 'সূরা কাহফ, জুমার checklist ও দরুদ' },
  { key: 'calendar', icon: 'calendar', label: 'মাসিক ক্যালেন্ডার', desc: 'পুরো মাসের নামাজের সময়সূচি' },
  { key: 'mosques', icon: 'location-pin', label: 'কাছের মসজিদ', desc: 'আশেপাশের মসজিদ ও দূরত্ব' },
  { key: 'names', icon: 'sparkles', label: 'আল্লাহর ৯৯ নাম', desc: 'অর্থসহ আসমাউল হুসনা' },
  { key: 'profiles', icon: 'mosque', label: 'মসজিদ প্রোফাইল', desc: 'প্রতিটি মসজিদের আলাদা জামাতের সময়' },
  { key: 'settings', icon: 'settings', label: 'সেটিংস', desc: 'রিমাইন্ডার, ব্যাকআপ ও থিম' },
]

export default function HamburgerMenu({ open, page, activeProfileName, onClose, onNavigate }: Props) {
  if (!open) return null
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="মেনু">
        <div className="drawer-head">
          <div className="drawer-head-row">
            <div>
              <div className="drawer-title">সালাত ট্র্যাকার</div>
              <div className="drawer-sub">সক্রিয় মসজিদ: {activeProfileName}</div>
            </div>
            <button type="button" className="drawer-close" onClick={onClose} aria-label="মেনু বন্ধ করুন">
              <Icon name="close" size={18} />
            </button>
          </div>
          <GeoDivider />
        </div>
        <nav className="drawer-list">
          {ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`drawer-item ${page === item.key ? 'active' : ''}`}
              onClick={() => onNavigate(item.key)}
              aria-current={page === item.key ? 'page' : undefined}
            >
              <span className="drawer-icon" aria-hidden>
                <Icon name={item.icon} size={22} />
              </span>
              <span className="drawer-text">
                <span className="drawer-label">{item.label}</span>
                <span className="drawer-desc">{item.desc}</span>
              </span>
              {page === item.key && <span className="drawer-here" aria-hidden />}
            </button>
          ))}
        </nav>
        <p className="drawer-foot">সব তথ্য শুধু আপনার ডিভাইসেই থাকে — কোনো account লাগে না</p>
      </aside>
    </div>
  )
}
