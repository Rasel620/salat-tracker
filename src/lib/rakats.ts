// নামাজের রাকাত — প্রতিটি নামাজে ফরজ, সুন্নত, ওয়াজিব ও নফল কয় রাকাত,
// হানাফি মাজহাব অনুযায়ী, পড়ার ক্রমে। সংখ্যাগুলো প্রচলিত হানাফি চার্ট
// অনুযায়ী (ফজর ৪, যোহর ১২, আসর ৮, মাগরিব ৭, এশা ১৫, জুমা ১৪)।

export type RakatKind =
  | 'fard'
  | 'sunnah-muakkadah'
  | 'sunnah-ghair'
  | 'wajib'
  | 'nafl'

export interface RakatKindInfo {
  label: string
  desc: string
}

export const RAKAT_KINDS: Record<RakatKind, RakatKindInfo> = {
  fard: {
    label: 'ফরজ',
    desc: 'অবশ্য করণীয় — ছাড়লে গুনাহ, কাজা করতে হয়',
  },
  'sunnah-muakkadah': {
    label: 'সুন্নত (মুয়াক্কাদা)',
    desc: 'রাসূলুল্লাহ (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) নিয়মিত পড়তেন — ছাড়া উচিত নয়',
  },
  'sunnah-ghair': {
    label: 'সুন্নত (গায়রে মুয়াক্কাদা)',
    desc: 'মাঝে মাঝে পড়তেন — সওয়াব আছে, ছাড়লে গুনাহ নেই',
  },
  wajib: {
    label: 'ওয়াজিব',
    desc: 'ফরজের কাছাকাছি — বিতর ছাড়া উচিত নয়',
  },
  nafl: {
    label: 'নফল',
    desc: 'অতিরিক্ত — পড়লে সওয়াব, না পড়লে গুনাহ নেই',
  },
}

export interface RakatRow {
  label: string
  count: number
  kind: RakatKind
  /** কখন পড়া হয়: 'ফরজের আগে' / 'ফরজের পরে' / 'খুতবার আগে' / 'জামাতে' / '' */
  when: string
}

export interface PrayerRakats {
  id: string
  name: string
  sub?: string
  total: number
  rows: RakatRow[]
  note?: string
}

export const PRAYER_RAKATS: PrayerRakats[] = [
  {
    id: 'fajr',
    name: 'ফজর',
    total: 4,
    rows: [
      { label: 'সুন্নত (মুয়াক্কাদা)', count: 2, kind: 'sunnah-muakkadah', when: 'ফরজের আগে' },
      { label: 'ফরজ', count: 2, kind: 'fard', when: '' },
    ],
  },
  {
    id: 'dhuhr',
    name: 'যোহর',
    total: 12,
    rows: [
      { label: 'সুন্নত (মুয়াক্কাদা)', count: 4, kind: 'sunnah-muakkadah', when: 'ফরজের আগে' },
      { label: 'ফরজ', count: 4, kind: 'fard', when: '' },
      { label: 'সুন্নত (মুয়াক্কাদা)', count: 2, kind: 'sunnah-muakkadah', when: 'ফরজের পরে' },
      { label: 'নফল', count: 2, kind: 'nafl', when: '' },
    ],
  },
  {
    id: 'asr',
    name: 'আসর',
    total: 8,
    rows: [
      { label: 'সুন্নত (গায়রে মুয়াক্কাদা)', count: 4, kind: 'sunnah-ghair', when: 'ফরজের আগে' },
      { label: 'ফরজ', count: 4, kind: 'fard', when: '' },
    ],
  },
  {
    id: 'maghrib',
    name: 'মাগরিব',
    total: 7,
    rows: [
      { label: 'ফরজ', count: 3, kind: 'fard', when: '' },
      { label: 'সুন্নত (মুয়াক্কাদা)', count: 2, kind: 'sunnah-muakkadah', when: 'ফরজের পরে' },
      { label: 'নফল', count: 2, kind: 'nafl', when: '' },
    ],
  },
  {
    id: 'isha',
    name: 'এশা',
    total: 15,
    rows: [
      { label: 'সুন্নত (গায়রে মুয়াক্কাদা)', count: 4, kind: 'sunnah-ghair', when: 'ফরজের আগে' },
      { label: 'ফরজ', count: 4, kind: 'fard', when: '' },
      { label: 'সুন্নত (মুয়াক্কাদা)', count: 2, kind: 'sunnah-muakkadah', when: 'ফরজের পরে' },
      { label: 'নফল', count: 2, kind: 'nafl', when: '' },
      { label: 'বিতর (ওয়াজিব)', count: 3, kind: 'wajib', when: '' },
    ],
    note: 'বিতরের আগে আরও ২ রাকাত নফল পড়া যায় — তাহলে মোট ১৭ রাকাত হয়।',
  },
  {
    id: 'jumuah',
    name: 'জুমা',
    sub: 'শুক্রবার — যোহরের বদলে',
    total: 14,
    rows: [
      { label: 'সুন্নত (মুয়াক্কাদা)', count: 4, kind: 'sunnah-muakkadah', when: 'খুতবার আগে' },
      { label: 'ফরজ', count: 2, kind: 'fard', when: 'জামাতে' },
      { label: 'সুন্নত (মুয়াক্কাদা)', count: 4, kind: 'sunnah-muakkadah', when: 'ফরজের পরে' },
      { label: 'সুন্নত (মুয়াক্কাদা)', count: 2, kind: 'sunnah-muakkadah', when: '' },
      { label: 'নফল', count: 2, kind: 'nafl', when: '' },
    ],
  },
]

/** দিনের মোট হিসাব (পাঁচ ওয়াক্ত, জুমা ছাড়া): ফরজ ১৭ · সুন্নত মুয়াক্কাদা ১২ ·
 *  সুন্নত গায়রে মুয়াক্কাদা ৮ · ওয়াজিব ৩ · নফল ৬ = ৪৬ রাকাত। */
export const DAY_TOTALS: { kind: RakatKind; count: number }[] = [
  { kind: 'fard', count: 17 },
  { kind: 'sunnah-muakkadah', count: 12 },
  { kind: 'sunnah-ghair', count: 8 },
  { kind: 'wajib', count: 3 },
  { kind: 'nafl', count: 6 },
]
