// কুরআন তিলাওয়াতের ক্বারী — HadithBD-র ১৩ জনের মধ্যে যাদের প্রতি-আয়াত
// অডিও ফাইল সরাসরি যাচাই করা গেছে, শুধু তারাই আছে (৮ জন)। বাকি ৪ জন
// (আল-জুহানী, আল-কাসিম, ইয়াসির আল-দোশারী, সাদ আল-গামেদী) — কোনো
// খোলা সোর্সে তাদের প্রতি-আয়াত ফাইল মেলেনি, তাই তালিকায় নেই।
// EveryAyah: সূরা+আয়াত নম্বর (SSSAAA) · islamic.network CDN: বৈশ্বিক
// আয়াত নম্বর (১–৬২৩৬)। দুটো প্যাটার্নই ফাতিহা ১:১, বাকারা ২:২৫৫ ও
// শেষ আয়াত (৬২৩৬) দিয়ে যাচাই করা (২০২৬-১২-১১)।
import { SURAHS } from './quranData'

const pad3 = (n: number) => String(n).padStart(3, '0')

/** বৈশ্বিক আয়াত নম্বর (১–৬২৩৬) — islamic.network CDN-এর জন্য। */
export function globalAyahNo(surahNo: number, ayahNo: number): number {
  let n = ayahNo
  for (const s of SURAHS) {
    if (s.n >= surahNo) break
    n += s.ayahs
  }
  return n
}

export interface QuranReciter {
  id: string
  /** তালিকায় দেখানো নাম। */
  bn: string
  /** "শুনুন — …" বোতামে দেখানো ছোট নাম। */
  short: string
  /** প্রতি-আয়াতের অডিও ফাইলের ঠিকানা। */
  url: (surahNo: number, ayahNo: number, globalNo: number) => string
}

export const QURAN_RECITERS: QuranReciter[] = [
  {
    id: 'alafasy',
    bn: 'মিশারী রাশিদ আল-আফাসি',
    short: 'আলাফাসী',
    url: (s, a) => `https://everyayah.com/data/Alafasy_128kbps/${pad3(s)}${pad3(a)}.mp3`,
  },
  {
    id: 'sudais',
    bn: 'শাইখ আব্দুর রহমান আস-সুদাইস',
    short: 'সুদাইস',
    url: (s, a) => `https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/${pad3(s)}${pad3(a)}.mp3`,
  },
  {
    id: 'shuraym',
    bn: 'শাইখ সৌদ আশ-শুরাইম',
    short: 'শুরাইম',
    url: (s, a) => `https://everyayah.com/data/Saood_ash-Shuraym_128kbps/${pad3(s)}${pad3(a)}.mp3`,
  },
  {
    id: 'husary',
    bn: 'শাইখ মাহমুদ খলিল আল-হুসারি',
    short: 'হুসারি',
    url: (_s, _a, g) => `https://cdn.islamic.network/quran/audio/128/ar.husary/${g}.mp3`,
  },
  {
    id: 'hudhaify',
    bn: 'শাইখ আলী বিন আবদুর রহমান আল-হুজায়ফী',
    short: 'হুজায়ফী',
    url: (_s, _a, g) => `https://cdn.islamic.network/quran/audio/128/ar.hudhaify/${g}.mp3`,
  },
  {
    id: 'ayyoub',
    bn: 'শাইখ মুহাম্মাদ আইয়ুব',
    short: 'আইয়ুব',
    url: (_s, _a, g) => `https://cdn.islamic.network/quran/audio/128/ar.muhammadayyoub/${g}.mp3`,
  },
  {
    id: 'jaber',
    bn: 'শাইখ আলী জাবের',
    short: 'জাবের',
    url: (s, a) => `https://everyayah.com/data/Ali_Jaber_64kbps/${pad3(s)}${pad3(a)}.mp3`,
  },
  {
    id: 'akhdar',
    bn: 'শাইখ ইব্রাহীম আল-আখদার',
    short: 'আখদার',
    url: (s, a) => `https://everyayah.com/data/Ibrahim_Akhdar_32kbps/${pad3(s)}${pad3(a)}.mp3`,
  },
]
