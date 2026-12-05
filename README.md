# Salat Tracker — সালাত ট্র্যাকার

Daily Salat Tracker — location-wise namaz time, jamaat/alone tracking, Tahajjud, 7/30 days statistics, amol, dua & zikir. Bangla Islamic prayer tracker web app.

**Live:** https://rasel620.github.io/salat-tracker/

## Features

- **নামাজের সময়** — Aladhan API থেকে লোকেশন অনুযায়ী Fajr, Dhuhr, Asr, Maghrib, Isha-র ওয়াক্ত শুরুর সময় (default Dhaka; GPS, শহর বেছে নেওয়া বা নিজের শহর লেখা যায়), পরবর্তী ওয়াক্তের কাউন্টডাউন ও হিজরি তারিখ
- **জামাতের সময়** — প্রতিটি ওয়াক্তের পাশে জামাতের সময়ও দেখা যায় (ডিফল্ট: ফজর ০৫:৩০, যোহর ১৩:০০, আসর ১৬:৩০, মাগরিব ওয়াক্তের ৫ মিনিট পর, ইশা ১৯:৩০)। জামাতের সময়ে ট্যাপ করে বা "জামাতের সময়" সেকশন থেকে নিজের মসজিদ অনুযায়ী বদলানো যায় — একবার সেট করলে প্রতিদিন একই থাকে। Hero-তে পরবর্তী ওয়াক্ত ও পরবর্তী জামাত — দুটোরই কাউন্টডাউন দেখা যায়
- **প্রতিদিনের ট্র্যাক** — প্রতিটি ওয়াক্ত জামাত / একা / কাজা / হয়নি হিসেবে চিহ্নিত করা যায়, অগ্রগতি রিং-এ দেখা যায়
- **তাহাজ্জুদ ও বিতর** — রাকাতসহ ট্র্যাক
- **আমল** — দৈনিক আমল চেকলিস্ট, কুরআন তিলাওয়াত (পৃষ্ঠা/মিনিট) ও নোট
- **জিকির কাউন্টার** — ৮টি জিকির, ট্যাপ করে গোনা, লক্ষ্য ৩৩/১০০
- **পরিসংখ্যান** — গত ৭ দিন ও ৩০ দিনের চার্ট, স্ট্রিক, জামাতের হার, ওয়াক্তভিত্তিক হিসাব
- **দোয়া লাইব্রেরি** — ১২টি দোয়া (আরবি + উচ্চারণ + বাংলা অর্থ), সূরা গাইড, জিকিরের তালিকা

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
