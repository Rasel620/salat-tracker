// "সব ফিচার" — every feature in the app, in the same groups as the
// drawer, as grouped tiles. The single findable place: if a user cannot
// remember where something lives, it is here. Groups and items come from
// the shared nav model (src/lib/nav.ts), so the drawer and this page can
// never disagree.
import Icon from '../components/Icon'
import { NAV_GROUPS, type NavTarget } from '../lib/nav'

interface Props {
  onNavigate: (target: NavTarget) => void
}

export default function FeaturesPage({ onNavigate }: Props) {
  return (
    <div className="page-stack">
      {NAV_GROUPS.map((group) => (
        <section key={group.id} className="card">
          <h2>{group.title}</h2>
          <div className="feature-grid">
            {group.items.map((item) => (
              <button
                key={item.key}
                type="button"
                className="feature-tile"
                onClick={() => onNavigate(item.target)}
              >
                <span className="feature-tile-icon" aria-hidden>
                  <Icon name={item.icon} size={22} />
                </span>
                <span className="feature-tile-label">{item.label}</span>
                <span className="feature-tile-desc">{item.desc}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
