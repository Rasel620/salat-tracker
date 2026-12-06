# Salat Tracker — সালাত ট্র্যাকার

Daily Salat Tracker — location-wise namaz time, jamaat/alone tracking, Tahajjud, 7/30 days statistics, amol, dua & zikir. Bangla Islamic prayer tracker web app.

**Live:** https://rasel620.github.io/salat-tracker/

## Features

- **নামাজের সময়** — Aladhan API থেকে লোকেশন অনুযায়ী Fajr, Dhuhr, Asr, Maghrib, Isha-র ওয়াক্ত শুরুর সময় (হিসাব পদ্ধতি: University of Islamic Sciences, Karachi + হানাফি আসর — বাংলাদেশের মসজিদের সময়ের সঙ্গে মিলিয়ে নেওয়া; default Dhaka; GPS, শহর বেছে নেওয়া বা নিজের শহর লেখা যায়), পরবর্তী ওয়াক্তের লাইভ কাউন্টডাউন রিং ও হিজরি তারিখ; ডার্ক মোড (সিস্টেম + হাতে বদলানো যায়)
- **জামাতের সময়** — প্রতিটি ওয়াক্তের পাশে জামাতের সময়ও দেখা যায় (ডিফল্ট: ফজর ০৫:৩০, যোহর ১৩:০০, আসর ১৬:৩০, মাগরিব ওয়াক্তের ৫ মিনিট পর, ইশা ১৯:৩০)। জামাতের সময়ে ট্যাপ করে বা "জামাতের সময়" সেকশন থেকে নিজের মসজিদ অনুযায়ী বদলানো যায় — একবার সেট করলে প্রতিদিন একই থাকে। Hero-তে পরবর্তী ওয়াক্ত ও পরবর্তী জামাত — দুটোরই কাউন্টডাউন দেখা যায়
- **প্রতিদিনের ট্র্যাক** — নামাজের সারিতে ট্যাপ করলে লগ শিট খোলে (জামাতে / একা / কাজা, বড় বোতাম), ১০ সেকেন্ডের মধ্যে undo করা যায়; বর্তমান ওয়াক্ত হাইলাইট, মিস হলে নরম ভাষায় "কাজা করুন" হিন্ট, ৭ দিনের এক নজর স্ট্রিপ
- **তাহাজ্জুদ ও বিতর** — রাতের শেষ তৃতীয়াংশের শুরুর সময়সহ, রাকাতসহ ট্র্যাক
- **কিবলা** — কম্পাস ডায়াল, উত্তর থেকে ডিগ্রি, কাবা পর্যন্ত দূরত্ব, ক্যালিব্রেশন নির্দেশনা
- **আমল** — লণ্ঠন ভিজ্যুয়াল (আমল টিক দিলে জ্বলে ওঠে), গ্রুপ করা চেকলিস্ট, কুরআন তিলাওয়াত (পৃষ্ঠা/মিনিট) ও নোট
- **জিকির কাউন্টার** — বড় ট্যাপ সার্কেল (প্রোগ্রেস রিংসহ), ৮টি জিকির, লক্ষ্য ৩৩/১০০
- **পরিসংখ্যান** — স্কোর /১০০, স্ট্রিক + ব্যাজ (৭/১৪/৩০/১০০ দিন), ৩০ দিনের হিটম্যাপ, ৫-ওয়াক্তের রাডার চার্ট, জামাতের হার, এই মাস বনাম গত মাস — নরম, অপরাধবোধহীন ভাষায়
- **দোয়া লাইব্রেরি** — আজকের দোয়া, সার্চ, ক্যাটাগরি, আরবি অক্ষরের আকার বদলানো, বুকমার্ক; ১২টি দোয়া (আরবি + উচ্চারণ + বাংলা অর্থ), সূরা গাইড, জিকিরের তালিকা

সব তথ্য শুধু আপনার ডিভাইসে (localStorage) সংরক্ষিত হয় — কোনো সার্ভারে যায় না।

## Web — run locally

```bash
npm install
npm run dev
```

Production build (GitHub Pages-এর জন্য):

```bash
npm run build   # output: dist/
```

## Web — GitHub Pages

Repo-তে GitHub Pages চালু করুন (Settings → Pages → Deploy from a branch → `main` / root, অথবা `deploy.yml` workflow দিয়ে `dist/` deploy করুন)। Live link: https://rasel620.github.io/salat-tracker/

## Android app — same codebase (Capacitor)

একই কোড থেকে Android অ্যাপ বানানো যায়:

```bash
npm run build
npx cap add android   # প্রথমবার
npx cap sync android
```

তারপর `android/` ফোল্ডারটি Android Studio-তে খুলে APK build করুন। App ID: `com.rasel620.salattracker`

## Tech

Vite + React + TypeScript + Capacitor. Prayer times: [Aladhan API](https://aladhan.com/prayer-times-api).
