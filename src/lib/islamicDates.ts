/**
 * হিজরি তারিখের হিসাব — ব্রাউজারের Intl Islamic (Umm al-Qura) ক্যালেন্ডার
 * ব্যবহার করে। কোনো নতুন ডিপেন্ডেন্সি নেই। সব লেখা বাংলায়, আরবি হরফ নেই।
 */

export const HIJRI_MONTHS_BN: string[] = [
  'মহররম',
  'সফর',
  'রবিউল আউয়াল',
  'রবিউস সানি',
  'জমাদিউল আউয়াল',
  'জমাদিউস সানি',
  'রজব',
  'শাবান',
  'রমজান',
  'শাওয়াল',
  'জিলকদ',
  'জিলহজ',
]

export interface ImportantDate {
  /** ১–১২ (HIJRI_MONTHS_BN অনুযায়ী) */
  hijriMonth: number
  /** মাসের দিন (১–৩০) */
  hijriDay: number
  /** দিনটির নাম */
  bn: string
  /** ১–২ বাক্যের ব্যাখ্যা */
  desc: string
}

export const IMPORTANT_DATES: ImportantDate[] = [
  {
    hijriMonth: 1,
    hijriDay: 1,
    bn: 'ইসলামি নববর্ষ',
    desc: 'হিজরি সালের প্রথম দিন। এই দিন থেকেই নতুন হিজরি বছর শুরু হয়।',
  },
  {
    hijriMonth: 1,
    hijriDay: 10,
    bn: 'আশুরা',
    desc: 'মহররমের ১০ তারিখ। এই দিনে রোজা রাখা সুন্নত, আর আগের বা পরের একদিন মিলিয়ে রোজা রাখা উত্তম।',
  },
  {
    hijriMonth: 3,
    hijriDay: 12,
    bn: 'ঈদে মিলাদুন্নবী',
    desc: 'রবিউল আউয়ালের ১২ তারিখ। এই দিনে রাসূলুল্লাহ (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম)-এর জন্মবার্ষিকী পালিত হয়।',
  },
  {
    hijriMonth: 7,
    hijriDay: 27,
    bn: 'শবে মিরাজ',
    desc: 'রজবের ২৭ তারিখের রাত। এই রাতে রাসূলুল্লাহ (সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম) মিরাজে গিয়েছিলেন বলে প্রসিদ্ধ।',
  },
  {
    hijriMonth: 8,
    hijriDay: 15,
    bn: 'শবে বরাত',
    desc: 'শাবানের ১৫ তারিখের রাত। এ রাতে ইবাদত ও দোয়া করা হয় এবং পরের দিন রোজা রাখা হয়।',
  },
  {
    hijriMonth: 9,
    hijriDay: 1,
    bn: 'রোজা শুরু',
    desc: 'রমজানের প্রথম দিন থেকে ফরজ রোজা শুরু হয়। সাহরি ও ইফতারের সময় মেনে রোজা রাখতে হয়।',
  },
  {
    hijriMonth: 9,
    hijriDay: 27,
    bn: 'লাইলাতুল কদর (সম্ভাব্য)',
    desc: 'রমজানের শেষ দশকের বিজোড় রাতগুলোর মধ্যে কদরের রাত খোঁজা হয়। ২৭ রমজানকে সবচেয়ে সম্ভাব্য রাত ধরা হয়।',
  },
  {
    hijriMonth: 10,
    hijriDay: 1,
    bn: 'ঈদুল ফিতর',
    desc: 'শাওয়ালের ১ তারিখ। রমজান শেষে ঈদুল ফিতরের নামাজ আদায় করা হয় এবং ঈদের আগে ফিতরা দেওয়া হয়।',
  },
  {
    hijriMonth: 12,
    hijriDay: 9,
    bn: 'আরাফার দিন',
    desc: 'জিলহজের ৯ তারিখ। হজের সবচেয়ে গুরুত্বপূর্ণ দিন — হাজিরা আরাফাতের ময়দানে অবস্থান করেন। হাজি নন এমনদের জন্য এ দিন রোজা রাখা সুন্নত।',
  },
  {
    hijriMonth: 12,
    hijriDay: 10,
    bn: 'ঈদুল আজহা',
    desc: 'জিলহজের ১০ তারিখ। কোরবানির ঈদ — ঈদের নামাজের পর সামর্থ্যবানদের কোরবানি দিতে হয়।',
  },
  {
    hijriMonth: 12,
    hijriDay: 11,
    bn: 'তাশরিকের দিন',
    desc: '১১–১৩ জিলহজ তাশরিকের দিন। এই তিন দিন কোরবানি করা যায় এবং প্রত্যেক ফরজ নামাজের পর তাকবিরে তাশরিক পড়তে হয়।',
  },
]

export interface HijriParts {
  day: number
  month: number
  year: number
}

/**
 * গ্রেগরিয়ান তারিখ থেকে হিজরি দিন/মাস/বছর বের করে (Intl Umm al-Qura
 * ক্যালেন্ডার)। ব্রাউজারে ইসলামি ক্যালেন্ডার না থাকলে null ফেরত দেয়।
 */
export function hijriParts(date: Date): HijriParts | null {
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    })
    const parts = fmt.formatToParts(date)
    const get = (type: string): number => {
      const p = parts.find((x) => x.type === type)
      return p ? Number(p.value) : NaN
    }
    const day = get('day')
    const month = get('month')
    const year = get('year')
    if (Number.isNaN(day) || Number.isNaN(month) || Number.isNaN(year)) return null
    return { day, month, year }
  } catch {
    return null
  }
}
