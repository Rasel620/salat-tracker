// Shared navigation model — ONE source of truth for the drawer and the
// "সব ফিচার" page, so the two can never drift apart. Every feature in the
// app lives in exactly one group, with one icon, one Bangla label and one
// short description. Labels are deliberately distinct: the two calendars
// are "হিজরি ক্যালেন্ডার" (Hijri months + Islamic days) vs "নামাজের মাসিক
// সময়সূচি" (the month's waqt timetable) — never two near-identical names.
import type { Tab } from '../components/BottomNav'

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
  | 'quran'
  | 'namaz-duas'
  | 'rakats'
  | 'hadith'
  | 'zakat'
  | 'hijri'
  | 'quiz'
  | 'hajj'
  | 'qibla'
  | 'jamaat'
  | 'reminders'
  | 'backup'
  | 'features'

export const PAGE_TITLES: Record<Exclude<Page, 'home'>, string> = {
  profiles: 'মসজিদ প্রোফাইল',
  qaza: 'কাজা ট্র্যাকার',
  ramadan: 'রমজান',
  friday: 'শুক্রবার',
  calendar: 'নামাজের মাসিক সময়সূচি',
  mosques: 'কাছের মসজিদ',
  names: 'আল্লাহর ৯৯ নাম',
  settings: 'সেটিংস',
  quran: 'কুরআন',
  'namaz-duas': 'নামাজের দোয়া ও তাসবিহ',
  rakats: 'নামাজের রাকাত',
  hadith: 'হাদিস সংগ্রহ',
  zakat: 'যাকাত ক্যালকুলেটর',
  hijri: 'হিজরি ক্যালেন্ডার',
  quiz: 'ইসলামিক কুইজ',
  hajj: 'হজ্জ ও উমরাহ গাইড',
  qibla: 'কিবলা',
  jamaat: 'জামাতের সময়',
  reminders: 'রিমাইন্ডার',
  backup: 'ব্যাকআপ ও রিস্টোর',
  features: 'সব ফিচার',
}

/** Where a navigation item goes: a sub-page, or one of the 5 bottom tabs. */
export type NavTarget = { page: Page } | { tab: Tab }

export interface NavItem {
  key: string
  icon: string
  label: string
  desc: string
  target: NavTarget
}

export interface NavGroup {
  id: string
  title: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'daily',
    title: 'প্রতিদিন',
    items: [
      { key: 'qibla', icon: 'compass', label: 'কিবলা', desc: 'কিবলার দিক, দূরত্ব ও কম্পাস', target: { page: 'qibla' } },
      { key: 'jamaat', icon: 'users', label: 'জামাতের সময়', desc: 'আজকের জামাতের সময় দেখুন ও বদলান', target: { page: 'jamaat' } },
      { key: 'reminders', icon: 'bell', label: 'রিমাইন্ডার', desc: 'ওয়াক্ত ও জামাতের আগে নোটিফিকেশন', target: { page: 'reminders' } },
    ],
  },
  {
    id: 'namaz',
    title: 'নামাজ',
    items: [
      { key: 'qaza', icon: 'clock', label: 'কাজা ট্র্যাকার', desc: 'ছুটে যাওয়া নামাজের হিসাব ও প্ল্যান', target: { page: 'qaza' } },
      { key: 'rakats', icon: 'sunrise', label: 'নামাজের রাকাত', desc: 'প্রতিটি নামাজে ফরজ, সুন্নত, ওয়াজিব ও নফল কয় রাকাত', target: { page: 'rakats' } },
      { key: 'profiles', icon: 'mosque', label: 'মসজিদ প্রোফাইল', desc: 'প্রতিটি মসজিদের আলাদা জামাতের সময়', target: { page: 'profiles' } },
    ],
  },
  {
    id: 'knowledge',
    title: 'জ্ঞান',
    items: [
      { key: 'quran', icon: 'book-open', label: 'কুরআন', desc: 'বাংলা অনুবাদসহ সূরা পড়ুন', target: { page: 'quran' } },
      { key: 'namaz-duas', icon: 'hands-dua', label: 'নামাজের দোয়া ও তাসবিহ', desc: 'নামাজের ধাপে ধাপে দোয়া — আরবি, উচ্চারণ, অর্থ ও অডিও', target: { page: 'namaz-duas' } },
      { key: 'hadith', icon: 'bookmark', label: 'হাদিস সংগ্রহ', desc: 'সহিহ হাদিসের বাংলা অনুবাদ', target: { page: 'hadith' } },
      { key: 'dua', icon: 'hands-dua', label: 'দোয়া', desc: 'দৈনন্দিন দোয়া ও জিকিরের তালিকা', target: { tab: 'dua' } },
      { key: 'names', icon: 'sparkles', label: 'আল্লাহর ৯৯ নাম', desc: 'অর্থসহ আসমাউল হুসনা', target: { page: 'names' } },
    ],
  },
  {
    id: 'tools',
    title: 'টুলস',
    items: [
      { key: 'zakat', icon: 'chart', label: 'যাকাত ক্যালকুলেটর', desc: 'নিসাব ও ২.৫% যাকাতের হিসাব', target: { page: 'zakat' } },
      { key: 'hijri', icon: 'moon', label: 'হিজরি ক্যালেন্ডার', desc: 'হিজরি মাস ও গুরুত্বপূর্ণ ইসলামিক দিন', target: { page: 'hijri' } },
      { key: 'calendar', icon: 'calendar', label: 'নামাজের মাসিক সময়সূচি', desc: 'পুরো মাসের ওয়াক্তের সময়সূচি', target: { page: 'calendar' } },
      { key: 'mosques', icon: 'location-pin', label: 'কাছের মসজিদ', desc: 'আশেপাশের মসজিদ ও দূরত্ব', target: { page: 'mosques' } },
      { key: 'quiz', icon: 'star', label: 'ইসলামিক কুইজ', desc: 'প্রশ্নোত্তরে ইসলাম শিখুন', target: { page: 'quiz' } },
      { key: 'hajj', icon: 'kaaba', label: 'হজ্জ ও উমরাহ গাইড', desc: 'ধাপে ধাপে হজ্জ ও উমরাহ', target: { page: 'hajj' } },
    ],
  },
  {
    id: 'special',
    title: 'বিশেষ',
    items: [
      { key: 'ramadan', icon: 'lantern', label: 'রমজান', desc: 'সেহরি, ইফতার, রোজা ও তারাবি', target: { page: 'ramadan' } },
      { key: 'friday', icon: 'tasbih', label: 'শুক্রবার', desc: 'সূরা কাহফ, জুমার চেকলিস্ট ও দরুদ', target: { page: 'friday' } },
    ],
  },
  {
    id: 'data',
    title: 'সেটিংস ও ডেটা',
    items: [
      { key: 'settings', icon: 'settings', label: 'সেটিংস', desc: 'থিম, লোকেশন ও অ্যাপ সম্পর্কে', target: { page: 'settings' } },
      { key: 'backup', icon: 'save', label: 'ব্যাকআপ ও রিস্টোর', desc: 'সব তথ্য ডাউনলোড বা ফিরিয়ে আনুন', target: { page: 'backup' } },
    ],
  },
]
