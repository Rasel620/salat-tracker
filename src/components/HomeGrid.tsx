import Icon from './Icon'

interface Tile {
  key: string
  label: string
  icon: string
}

interface Section {
  title: string
  tiles: Tile[]
}

// Feature grid for the home screen. Keys are the same keys App.tsx's
// navigation uses: drawer pages, bottom tabs and the new feature pages
// (quran/hadith/zakat/hijri/quiz/hajj pages are coming separately).
// 'qibla' scrolls to the Qibla card on the home screen.
// Icons are canonical line icons from src/assets/icons/ only.
const SECTIONS: Section[] = [
  {
    title: 'ইলম ও আমল',
    tiles: [
      { key: 'quran', label: 'কুরআন', icon: 'book-open' },
      { key: 'hadith', label: 'হাদিস', icon: 'bookmark' },
      { key: 'zakat', label: 'যাকাত হিসাব', icon: 'chart' },
      { key: 'quiz', label: 'ইসলামিক কুইজ', icon: 'star' },
      { key: 'hajj', label: 'হজ ও উমরাহ', icon: 'kaaba' },
      { key: 'hijri', label: 'হিজরি ক্যালেন্ডার', icon: 'moon' },
      { key: 'dua', label: 'দোয়া', icon: 'hands-dua' },
      { key: 'namaz', label: 'নামাজের সময়', icon: 'mosque' },
    ],
  },
  {
    title: 'সেবা',
    tiles: [
      { key: 'qaza', label: 'কাজা ট্র্যাকার', icon: 'undo' },
      { key: 'ramadan', label: 'রমজান', icon: 'lantern' },
      { key: 'friday', label: 'শুক্রবার', icon: 'tasbih' },
      { key: 'calendar', label: 'মাসিক ক্যালেন্ডার', icon: 'calendar' },
      { key: 'mosques', label: 'কাছের মসজিদ', icon: 'location-pin' },
      { key: 'names', label: 'আল্লাহর ৯৯ নাম', icon: 'sparkles' },
      { key: 'profiles', label: 'মসজিদ প্রোফাইল', icon: 'users' },
      { key: 'qibla', label: 'কিবলা দিক', icon: 'compass' },
      { key: 'settings', label: 'সেটিংস', icon: 'settings' },
    ],
  },
]

interface Props {
  onOpen: (key: string) => void
}

export default function HomeGrid({ onOpen }: Props) {
  return (
    <div className="home-grid">
      {SECTIONS.map((section) => (
        <section key={section.title} className="feature-section" aria-label={section.title}>
          <h2 className="feature-title">{section.title}</h2>
          <div className="feature-grid">
            {section.tiles.map((tile) => (
              <button
                key={tile.key}
                type="button"
                className="feature-tile"
                onClick={() => onOpen(tile.key)}
                aria-label={tile.label}
              >
                <span className="feature-tile-icon">
                  <Icon name={tile.icon} size={26} />
                </span>
                <span className="feature-tile-label">{tile.label}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
