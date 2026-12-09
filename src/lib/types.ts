export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'
export type PrayerStatus = 'jamaat' | 'eka' | 'qaza' | 'hoyni' | ''

export interface PrayerTimes {
  fajr: string
  /** Sunrise (শূরুক) — Fajr's waqt ends here. From the Aladhan `Sunrise` timing. */
  sunrise: string
  dhuhr: string
  asr: string
  maghrib: string
  isha: string
  /** Imsak — sehri ends here (Ramadan). From the Aladhan `Imsak` timing. */
  imsak: string
  /** Hijri month number 1–12 (9 = Ramadan); 0 when unknown (offline fallback). */
  hijriMonth: number
  /** Hijri day of month; 0 when unknown. */
  hijriDay: number
  hijri: string
  date: string
}

/** One day of a monthly timetable (Calendar page). Times are "HH:MM" 24h. */
export interface CalendarDay {
  /** Gregorian date as returned by the API, "DD-MM-YYYY". */
  date: string
  day: number
  hijriLabel: string
  fajr: string
  sunrise: string
  dhuhr: string
  asr: string
  maghrib: string
  isha: string
}

/** Mosque jamaat times, "HH:MM" (24h). Fixed per mosque — stored once, used every day. */
/** Maghrib: '' means auto — 5 minutes after the Maghrib waqt start. */
export type JamaatTimes = Record<PrayerKey, string>

export const DEFAULT_JAMAAT_TIMES: JamaatTimes = {
  fajr: '05:30',
  dhuhr: '13:00',
  asr: '16:30',
  maghrib: '',
  isha: '19:30',
}

/** A named mosque profile — its own set of jamaat times. One profile is
 *  active at a time; the Namaz tab and reminders use the active profile. */
export interface MosqueProfile {
  id: string
  name: string
  times: JamaatTimes
}

export interface DayLog {
  date: string // YYYY-MM-DD
  prayers: Record<PrayerKey, PrayerStatus>
  tahajjud: boolean
  tahajjudRakat: number
  witr: boolean
  amol: Record<string, boolean>
  tilawatPages: number
  tilawatMinutes: number
  note: string
  zikir: Record<string, number>
}

export interface LocationSetting {
  label: string
  kind: 'city' | 'gps'
  city?: string
  country?: string
  latitude?: number
  longitude?: number
  /**
   * GPS only: the coordinates the label was reverse-geocoded at. The label
   * is reused without re-fetching while fixes stay within ~1 km of this
   * point (see lib/geocode.ts); a bigger move re-resolves the place name.
   */
  resolvedAt?: { lat: number; lon: number }
}

export const PRAYERS: { key: PrayerKey; bn: string; en: string }[] = [
  { key: 'fajr', bn: 'ফজর', en: 'Fajr' },
  { key: 'dhuhr', bn: 'যোহর', en: 'Dhuhr' },
  { key: 'asr', bn: 'আসর', en: 'Asr' },
  { key: 'maghrib', bn: 'মাগরিব', en: 'Maghrib' },
  { key: 'isha', bn: 'ইশা', en: 'Isha' },
]

export const STATUS_LABELS: Record<Exclude<PrayerStatus, ''>, string> = {
  jamaat: 'জামাত',
  eka: 'একা',
  qaza: 'কাজা',
  hoyni: 'হয়নি',
}

/**
 * Complete status sentences for the prayer-card status line. Each status
 * carries its own full label — do NOT build these from STATUS_LABELS plus
 * a shared suffix: "✓ " + "হয়নি" + " পড়া হয়েছে" produced the garbled,
 * contradictory "✓ হয়নি পড়া হয়েছে" (green check on a not-prayed state).
 */
export const STATUS_LINES: Record<Exclude<PrayerStatus, ''>, string> = {
  jamaat: '✓ জামাতে পড়া হয়েছে',
  eka: '✓ একা পড়া হয়েছে',
  qaza: '✓ কাজা পড়া হয়েছে',
  hoyni: '✗ পড়া হয়নি',
}

export const AMOL_ITEMS = [
  { id: 'fajr-sunnah', label: 'ফজরের সুন্নত' },
  { id: 'morning-azkar', label: 'সকালের আজকার' },
  { id: 'evening-azkar', label: 'সন্ধ্যার আজকার' },
  { id: 'quran', label: 'কুরআন তিলাওয়াত' },
  { id: 'durud', label: 'দরুদ শরীফ (১০০ বার)' },
  { id: 'istighfar', label: 'ইস্তিগফার (১০০ বার)' },
  { id: 'sura-mulk', label: 'সূরা মুলক (রাতে)' },
  { id: 'tahajjud-niyat', label: 'তাহাজ্জুদের নিয়ত' },
]

export const ZIKIRS = [
  { id: 'subhanallah', arabic: 'سُبْحَانَ اللَّهِ', bn: 'সুবহানাল্লাহ', translit: 'সুবহানাল্লাহ', meaning: 'আল্লাহ সকল ত্রুটি থেকে পবিত্র', target: 33 },
  { id: 'alhamdulillah', arabic: 'الْحَمْدُ لِلَّهِ', bn: 'আলহামদুলিল্লাহ', translit: 'আলহামদুলিল্লাহ', meaning: 'সকল প্রশংসা আল্লাহর', target: 33 },
  { id: 'allahu-akbar', arabic: 'اللَّهُ أَكْبَرُ', bn: 'আল্লাহু আকবার', translit: 'আল্লাহু আকবার', meaning: 'আল্লাহ সবচেয়ে বড়', target: 33 },
  { id: 'la-ilaha', arabic: 'لَا إِلَهَ إِلَّا اللَّهُ', bn: 'লা ইলাহা ইল্লাল্লাহ', translit: 'লা ইলাহা ইল্লাল্লাহ', meaning: 'আল্লাহ ছাড়া কোনো ইলাহ নেই', target: 100 },
  { id: 'astaghfirullah', arabic: 'أَسْتَغْفِرُ اللَّهَ', bn: 'আস্তাগফিরুল্লাহ', translit: 'আস্তাগফিরুল্লাহ', meaning: 'আমি আল্লাহর কাছে ক্ষমা চাই', target: 100 },
  { id: 'durud', arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', bn: 'দরুদ শরীফ', translit: 'আল্লাহুম্মা সাল্লি আলা মুহাম্মাদ', meaning: 'হে আল্লাহ! মুহাম্মাদ (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম)-এর উপর রহমত নাযিল করুন', target: 100 },
  { id: 'hasbunallah', arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', bn: 'হাসবুনাল্লাহু ওয়া নি’মাল ওয়াকিল', translit: 'হাসবুনাল্লাহু ওয়া নি’মাল ওয়াকিল', meaning: 'আল্লাহই আমাদের জন্য যথেষ্ট, তিনি উত্তম কর্মবিধায়ক', target: 33 },
  { id: 'la-hawla', arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', bn: 'লা হাওলা ওয়ালা কুওয়াতা ইল্লা বিল্লাহ', translit: 'লা হাওলা ওয়ালা কুওয়াতা ইল্লা বিল্লাহ', meaning: 'আল্লাহর সাহায্য ছাড়া কোনো ক্ষমতা ও শক্তি নেই', target: 33 },
]

export const CITIES: { label: string; city: string; lat: number; lon: number }[] = [
  { label: 'ঢাকা', city: 'Dhaka', lat: 23.8103, lon: 90.4125 },
  { label: 'চট্টগ্রাম', city: 'Chattogram', lat: 22.3569, lon: 91.7832 },
  { label: 'সিলেট', city: 'Sylhet', lat: 24.8949, lon: 91.8687 },
  { label: 'খুলনা', city: 'Khulna', lat: 22.8456, lon: 89.5403 },
  { label: 'রাজশাহী', city: 'Rajshahi', lat: 24.3745, lon: 88.6042 },
  { label: 'বরিশাল', city: 'Barishal', lat: 22.701, lon: 90.3535 },
  { label: 'রংপুর', city: 'Rangpur', lat: 25.7439, lon: 89.2752 },
  { label: 'ময়মনসিংহ', city: 'Mymensingh', lat: 24.7471, lon: 90.4203 },
  { label: 'কুমিল্লা', city: 'Cumilla', lat: 23.4683, lon: 91.1789 },
  { label: 'নারায়ণগঞ্জ', city: 'Narayanganj', lat: 23.6238, lon: 90.5 },
  { label: 'গাজীপুর', city: 'Gazipur', lat: 23.9999, lon: 90.4203 },
  { label: 'কক্সবাজার', city: "Cox's Bazar", lat: 21.4272, lon: 92.0058 },
]

export const DUAS = [
  { title: 'ঘুম থেকে ওঠার দোয়া', arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', translit: 'আলহামদু লিল্লাহিল্লাযি আহইয়ানা বা’দা মা আমাতানা ওয়া ইলাইহিন নুশুর', meaning: 'সকল প্রশংসা আল্লাহর, যিনি আমাদের মৃত্যুর পর জীবিত করলেন এবং তাঁরই দিকে প্রত্যাবর্তন।' },
  { title: 'খাবার আগে', arabic: 'بِسْمِ اللَّهِ وَعَلَى بَرَكَةِ اللَّهِ', translit: 'বিসমিল্লাহি ওয়া আলা বারাকাতিল্লাহ', meaning: 'আল্লাহর নামে এবং আল্লাহর বরকতের ওপর (শুরু করছি)।' },
  { title: 'খাবার পরে', arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مِنَ الْمُسْلِمِينَ', translit: 'আলহামদু লিল্লাহিল্লাযি আত’আমানা ওয়া সাকানা ওয়া জা’আলানা মিনাল মুসলিমিন', meaning: 'সকল প্রশংসা আল্লাহর, যিনি আমাদের খাওয়ালেন, পান করালেন এবং মুসলিম বানালেন।' },
  { title: 'মসজিদে প্রবেশের দোয়া', arabic: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ', translit: 'আল্লাহুম্মাফতাহ লি আবওয়াবা রাহমাতিক', meaning: 'হে আল্লাহ! আমার জন্য আপনার রহমতের দরজাগুলো খুলে দিন।' },
  { title: 'মসজিদ থেকে বের হওয়ার দোয়া', arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ', translit: 'আল্লাহুম্মা ইন্নি আসআলুকা মিন ফাদলিক', meaning: 'হে আল্লাহ! আমি আপনার অনুগ্রহ প্রার্থনা করছি।' },
  { title: 'ঘরে প্রবেশের দোয়া', arabic: 'بِسْمِ اللَّهِ وَلَجْنَا وَبِسْمِ اللَّهِ خَرَجْنَا وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا', translit: 'বিসমিল্লাহি ওয়ালাজনা ওয়া বিসমিল্লাহি খারাজনা ওয়া আলাল্লাহি রাব্বিনা তাওয়াক্কালনা', meaning: 'আল্লাহর নামে প্রবেশ করলাম, আল্লাহর নামে বের হলাম, আর আমাদের রব আল্লাহর ওপর ভরসা করলাম।' },
  { title: 'সফরের দোয়া', arabic: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ', translit: 'সুবহানাল্লাযি সাখখারা লানা হাযা ওয়া মা কুন্না লাহু মুকরিনিন, ওয়া ইন্না ইলা রাব্বিনা লামুনকালিবুন', meaning: 'পবিত্র সেই সত্তা, যিনি এটিকে আমাদের অধীন করে দিয়েছেন, অথচ আমরা এর ওপর ক্ষমতাবান ছিলাম না। আর নিশ্চয় আমরা আমাদের রবের দিকেই ফিরে যাব।' },
  { title: 'আয়াতুল কুরসি (সংক্ষেপে পরিচিতি)', arabic: 'اللَّهُ لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ', translit: 'আল্লাহু লা ইলাহা ইল্লা হুয়াল হাইয়্যুল কাইয়্যুম', meaning: 'আল্লাহ ছাড়া কোনো ইলাহ নেই, তিনি চিরঞ্জীব, সবকিছুর ধারক।' },
  { title: 'মা-বাবার জন্য দোয়া', arabic: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا', translit: 'রাব্বির হামহুমা কামা রাব্বায়ানি সাগিরা', meaning: 'হে আমার রব! তাঁদের প্রতি দয়া করুন, যেমন তাঁরা শৈশবে আমাকে লালন-পালন করেছেন।' },
  { title: 'জ্ঞান বৃদ্ধির দোয়া', arabic: 'رَبِّ زِدْنِي عِلْمًا', translit: 'রাব্বি যিদনি ইলমা', meaning: 'হে আমার রব! আমার জ্ঞান বাড়িয়ে দিন।' },
  { title: 'বিপদে ধৈর্যের দোয়া', arabic: 'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ', translit: 'ইন্না লিল্লাহি ওয়া ইন্না ইলাইহি রাজিউন', meaning: 'নিশ্চয় আমরা আল্লাহর জন্য এবং নিশ্চয় আমরা তাঁর দিকেই ফিরে যাব।' },
  { title: 'ঘুমানোর দোয়া', arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', translit: 'বিসমিকা আল্লাহুম্মা আমুতু ওয়া আহইয়া', meaning: 'হে আল্লাহ! আপনার নামে মরি এবং আপনার নামেই বাঁচি।' },
]

export const SURAS = [
  { name: 'সূরা ফাতিহা', info: '১ম সূরা · ৭ আয়াত · মাক্কি — প্রত্যেক নামাজে পড়া হয়' },
  { name: 'সূরা ইখলাস', info: '১১২তম সূরা · ৪ আয়াত · মাক্কি — এক-তৃতীয়াংশ কুরআনের সমান' },
  { name: 'সূরা ফালাক', info: '১১৩তম সূরা · ৫ আয়াত · মাদানি — সকাল-সন্ধ্যার সুরক্ষার সূরা' },
  { name: 'সূরা নাস', info: '১১৪তম সূরা · ৬ আয়াত · মাদানি — শয়তানের কুমন্ত্রণা থেকে আশ্রয়' },
  { name: 'আয়াতুল কুরসি', info: 'সূরা বাকারা, আয়াত ২৫৫ — প্রত্যেক ফরজ নামাজের পর পড়া সুন্নত' },
  { name: 'সূরা মুলক', info: '৬৭তম সূরা · ৩০ আয়াত · মাক্কি — রাতে পড়লে কবরের আজাব থেকে সুরক্ষা' },
  { name: 'সূরা কাহফ', info: '১৮তম সূরা · ১১০ আয়াত · মাক্কি — জুমার দিনে পড়া সুন্নত' },
  { name: 'সূরা ইয়াসিন', info: '৩৬তম সূরা · ৮৩ আয়াত · মাক্কি — কুরআনের হৃদয়' },
]
