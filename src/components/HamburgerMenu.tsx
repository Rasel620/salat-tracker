// Hamburger drawer — grouped, not one long flat list. Groups and items
// come from the shared nav model (src/lib/nav.ts), the same model the
// "সব ফিচার" page uses. Daily-used things sit in the top group (কিবলা
// first); the two calendars have clearly different labels; every row is
// the same height with the same 22px icon and 16px label.
import Icon from './Icon'
import GeoDivider from './GeoDivider'
import { NAV_GROUPS, PAGE_TITLES, type NavItem, type NavTarget, type Page } from '../lib/nav'
import type { Tab } from './BottomNav'

export type { Page }
export { PAGE_TITLES }

interface Props {
  open: boolean
  page: Page
  tab: Tab
  activeProfileName: string
  onClose: () => void
  onNavigate: (target: NavTarget) => void
}

function isActive(item: NavItem, page: Page, tab: Tab): boolean {
  return 'page' in item.target
    ? item.target.page === page
    : page === 'home' && item.target.tab === tab
}

function DrawerItem({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate: (t: NavTarget) => void }) {
  return (
    <button
      type="button"
      className={`drawer-item ${active ? 'active' : ''} ${item.key === 'features' ? 'featured' : ''}`}
      onClick={() => onNavigate(item.target)}
      aria-current={active ? 'page' : undefined}
    >
      <span className="drawer-icon" aria-hidden>
        <Icon name={item.icon} size={22} />
      </span>
      <span className="drawer-text">
        <span className="drawer-label">{item.label}</span>
        <span className="drawer-desc">{item.desc}</span>
      </span>
      {active && <span className="drawer-here" aria-hidden />}
    </button>
  )
}

const TOP_ITEMS: NavItem[] = [
  { key: 'features', icon: 'menu', label: 'সব ফিচার', desc: 'অ্যাপের সব ফিচার এক জায়গায়', target: { page: 'features' } },
  { key: 'home', icon: 'home', label: 'হোম', desc: 'আজকের নামাজ ও সময়', target: { page: 'home' } },
]

export default function HamburgerMenu({ open, page, tab, activeProfileName, onClose, onNavigate }: Props) {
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
          <div className="drawer-group">
            {TOP_ITEMS.map((item) => (
              <DrawerItem key={item.key} item={item} active={isActive(item, page, tab)} onNavigate={onNavigate} />
            ))}
          </div>
          {NAV_GROUPS.map((group) => (
            <div key={group.id} className="drawer-group">
              <div className="drawer-group-title">{group.title}</div>
              {group.items.map((item) => (
                <DrawerItem key={item.key} item={item} active={isActive(item, page, tab)} onNavigate={onNavigate} />
              ))}
            </div>
          ))}
        </nav>
        <p className="drawer-foot">সব তথ্য শুধু আপনার ডিভাইসেই থাকে — কোনো account লাগে না</p>
      </aside>
    </div>
  )
}
