# Salat Tracker — Icon Set

Proper line icons for the redesign, replacing every emoji currently used as an
icon in the app. One set, one style throughout (unslop rules):

- 24×24 grid, `viewBox="0 0 24 24"`
- `stroke="currentColor"`, `stroke-width="1.5"`, round caps & joins, `fill="none"`
  (a few icons use small `fill="currentColor"` dots: `locate`, `palette`)
- Icons inherit the text color via CSS `currentColor` — tint them from the
  component, never per-file.

**Figma source:** file "Salat Tracker Icons" —
https://www.figma.com/design/a1koyg46g3cUZTNr7gzDU7
All 50 icons were drawn in that file (frame `Salat Tracker Icons`, nodes named
`icon/<name>`). During SVG export the Figma Starter-plan MCP limit was hit
after 24 exports, so the remaining icons were completed as hand-crafted SVGs
from the exact same source geometry/style. When the Figma quota returns, the
hand-crafted ones can be re-exported from the Figma file and swapped 1:1
(same filenames).

**Source key:** `figma` = exported from Figma · `handcrafted` = hand-written
fallback (identical spec) · `figma-file` = drawn in Figma, export blocked by
the plan limit, file completed by parallel work in the same spec — verify
against the Figma file on the next quota reset.

| File | Replaces | Used in app | Source |
|---|---|---|---|
| `mosque.svg` | 🕌 | BottomNav নামাজ tab · PrayerCard জামাত chip · JamaatSettings · ProfilesPage · reminder text | figma |
| `book-open.svg` | 📖 | BottomNav আমল tab · FridayPage সূরা কাহফ | figma |
| `chart.svg` | 📊 | BottomNav পরিসংখ্যান tab | figma |
| `hands-dua.svg` | 🤲 | BottomNav দোয়া tab · DuaLibrary · PrayerCard দোয়া row · StatsTab | handcrafted |
| `menu.svg` | ☰ | Header / Hero ☰ button | figma |
| `home.svg` | 🏠 | HamburgerMenu হোম · PrayerCard বাসার মসজিদ chip | figma |
| `clock.svg` | ⏰ | HamburgerMenu কাজা ট্র্যাকার · reminders | figma |
| `moon.svg` | 🌙 | HamburgerMenu রমজান · তাহাজ্জুদ card · Hero · QazaPage · RamadanPage · SettingsPage ডার্ক থিম | figma-file |
| `tasbih.svg` | 📿 | HamburgerMenu শুক্রবার · FridayPage দরুদ counter | figma |
| `calendar.svg` | 📅 | HamburgerMenu মাসিক ক্যালেন্ডার | figma |
| `location-pin.svg` | 📍 | HamburgerMenu কাছের মসজিদ · Hero লোকেশন · LocationPicker GPS · MosquesPage | figma |
| `sparkles.svg` | ✨ | HamburgerMenu আল্লাহর ৯৯ নাম · AmolTab · FridayPage | handcrafted |
| `settings.svg` | ⚙️ | HamburgerMenu সেটিংস | handcrafted |
| `close.svg` | ✕ | Drawer close · PrayerCard sheet close | handcrafted |
| `check.svg` | ✓ | Status lines · QazaPage কাজা পড়লাম · FridayPage checklist · RamadanPage রোজা · ProfilesPage সক্রিয় | figma |
| `circle.svg` | ○ | Unmarked toggle state (তাহাজ্জুদ/বিতর, রোজা) | figma |
| `sun.svg` | ☀ | Hero daytime · SettingsPage লাইট থিম | figma |
| `sunrise.svg` | — | সূর্যোদয় (Fajr waqt end, সময় তালিকা) | handcrafted |
| `sunset.svg` | — | মাগরিব / ইফতার (RamadanPage) | handcrafted |
| `hourglass.svg` | ⏳ | Hero countdown অপেক্ষা | handcrafted |
| `bell.svg` | 🔔 | SettingsPage রিমাইন্ডার · reminder notifications | figma |
| `undo.svg` | ↩ | PrayerCard undo · QazaPage undo | figma-file |
| `refresh.svg` | ↺ | AmolTab জিকির reset · FridayPage দরুদ reset | handcrafted |
| `repeat.svg` | 🔁 | PrayerCard প্রোফাইল switch chip | figma |
| `edit.svg` | ✏️ | PrayerCard জামাত সময় edit | figma |
| `kaaba.svg` | 🕋 | Qibla section header | figma |
| `compass.svg` | 🧭 | Qibla compass | figma-file |
| `flame.svg` | 🔥 | StatsTab streak | figma-file |
| `medal.svg` | 🏅 | StatsTab achievement | handcrafted |
| `lock.svg` | 🔒 | StatsTab locked achievement | figma-file |
| `star.svg` | ★ / ☆ | DuaLibrary bookmark toggle · AmolTab rating stars (fill via CSS for ★) | figma-file |
| `chevron-down.svg` | ▾ | DuaLibrary expand / font-size toggle | figma |
| `chevron-up.svg` | ▴ | DuaLibrary collapse | figma |
| `arrow-left.svg` | ← | Sub-page back header | figma |
| `arrow-right.svg` | → | Hero / Qibla inline flows | figma |
| `lantern.svg` | 🕯 | AmolTab লণ্ঠন reward | handcrafted |
| `image.svg` | 🖼 | CalendarPage PNG download | figma-file |
| `palette.svg` | 🎨 | SettingsPage থিম | figma |
| `smartphone.svg` | 📱 | SettingsPage ডিভাইস অনুযায়ী থিম | handcrafted |
| `save.svg` | 💾 | SettingsPage ব্যাকআপ | figma |
| `download.svg` | ⬇ | SettingsPage export · CalendarPage CSV download | figma-file |
| `upload.svg` | ⬆ | SettingsPage import / restore | figma-file |
| `search.svg` | — | DuaLibrary search field (redesign) | handcrafted |
| `bookmark.svg` | — | DuaLibrary বুকমার্ক category | figma |
| `plus.svg` | + | Steppers (তারাবি, কাজা, জিকির) | handcrafted |
| `minus.svg` | − | Steppers (তারাবি) | handcrafted |
| `trash.svg` | — | ProfilesPage প্রোফাইল delete | handcrafted |
| `users.svg` | — | জামাতে status / প্রোফাইল (redesign) | handcrafted |
| `locate.svg` | — | GPS buttons (LocationPicker, MosquesPage — redesign) | handcrafted |
| `share.svg` | — | CalendarPage ছবি share | figma |

## Notes for the redesign step

- These files are **not wired into the UI yet** — the redesign pass imports
  them and removes the emoji.
- 13 extra SVGs sit in this folder from parallel work with duplicate/alias
  names (`award`, `beads`, `gear`, `hands`, `history`, `info`, `pencil`,
  `phone`, `pin`, `rotate`, `sliders`, `star8`, `x`). They cover the same
  concepts as files above — pick the canonical names from this index and
  delete the aliases when wiring up, so the app keeps exactly one icon set.
