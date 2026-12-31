# TravelLab: Full Build Prompt (Umrah, Hajj & Halal Tour Agency Platform)

> **How to use this file:** Copy everything below the line into your AI coding agent (or hand it to a developer) as the master build specification. It is written as direct instructions.

---

## 0. Role & Mission

You are a senior full-stack engineer. Build **TravelLab**, a production-ready, bilingual (Indonesian-first, English toggle), dual-currency (IDR / USD) website and operations platform for **one Indonesian Umrah, Hajj & Halal Tour agency** (single agency, not a marketplace).

The website must deliver this complete customer journey end-to-end:

```
Package Comparison  →  Seat Booking  →  DP & Installment Payments  →  Jamaah Portal (Passport / Visa Uploads)
```

It has **3 separate portals**:

| Portal            | Path        | Who                                                                                             | Purpose                                                                                                                                        |
| ----------------- | ----------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Jamaah Portal** | `/portal/*` | Customers (jamaah) and the person who booked for a family                                       | Bookings, installments, document uploads, visa, itinerary, manasik, e-ID card                                                                  |
| **Agency Portal** | `/agency/*` | The agency's operational staff (CS / sales, document officer, finance, tour leader / muthawwif) | Day-to-day operations: departures, seats, jamaah, document verification, visa processing, payments, manifests, rooming                         |
| **Admin Portal**  | `/admin/*`  | Agency owner / super admin                                                                      | Everything in Agency Portal **plus** packages and pricing, exchange rate, staff accounts and roles, CMS, business settings, audit log, backups |

Build it to be **maintainable for years**: clean architecture, strict TypeScript, typed data layer, reusable components, and clear folder boundaries so new packages, destinations, payment methods, languages, or features can be added without rewrites.

---

## 1. Tech Stack (Mandatory)

| Layer                    | Choice                                                        | Notes                                                                                                                             |
| ------------------------ | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Framework                | **Next.js 15+ (App Router)** + **React 19**                   | Server Components by default, Server Actions for mutations, Route Handlers for webhooks / APIs / crons                            |
| Language                 | **TypeScript (strict mode)**                                  | `"strict": true`, no `any`                                                                                                        |
| Styling                  | **Tailwind CSS v4** + **shadcn/ui** (Radix primitives)        | Brand tokens as CSS variables (see §3)                                                                                            |
| Animation                | **Motion** (`motion/react`, formerly Framer Motion)           | See §3.5. Always respect `prefers-reduced-motion`                                                                                 |
| Database / Backend store | **Upstash Redis** (provisioned via **Vercel Marketplace**)    | `@upstash/redis` REST client, the **only** data store (see §8)                                                                    |
| Rate limiting            | `@upstash/ratelimit`                                          | Login, register, seat hold, uploads, password reset, contact / inquiry forms                                                      |
| Payments                 | **Xendit** (Invoices API v2 + Webhooks)                       | QRIS, Virtual Accounts (BCA, BNI, BRI, Mandiri, Permata, BSI), e-wallets (OVO, DANA, ShopeePay, LinkAja), cards                   |
| Auth                     | **Custom email + password auth** built in-app                 | `bcryptjs` (cost 12), sessions stored in Redis (see §7)                                                                           |
| i18n                     | **next-intl**                                                 | Locale in URL (`/id/...`, `/en/...`) + cookie persistence (see §5)                                                                |
| Validation               | **Zod**                                                       | Every form, Server Action, Route Handler, and webhook payload                                                                     |
| Forms                    | **react-hook-form** + `@hookform/resolvers/zod`               |                                                                                                                                   |
| Email                    | **Resend** + **React Email** templates                        | Bilingual: verification, password reset, booking confirmation, invoices, receipts, reminders, document status                     |
| File storage             | **Vercel Blob**                                               | Passport / KTP / photo / visa uploads (served **only** via authenticated proxy, see §11), package images, PDFs, backups           |
| PDF                      | `@react-pdf/renderer`                                         | Invoices, receipts, e-ID card, itinerary, manifest                                                                                |
| Spreadsheet export       | `exceljs`                                                     | Flight manifest, rooming list, payment ledger                                                                                     |
| Date/time                | `date-fns` + `date-fns-tz`                                    | Stored in UTC, displayed in **Asia/Jakarta (WIB)**; itinerary also shows **Asia/Riyadh (AST)** for Saudi days                     |
| Hijri dates              | `Intl.DateTimeFormat` with `islamic-umalqura` calendar        | Show Hijri date next to Gregorian date on departures and itinerary                                                                |
| Scheduled jobs           | **GitHub Actions scheduled workflow** (Vercel Hobby friendly) | Calls protected `/api/cron/*` routes with `Authorization: Bearer CRON_SECRET`. **Do NOT put `crons` in `vercel.json`** (see §9.7) |
| Icons                    | `lucide-react`                                                |                                                                                                                                   |
| Analytics                | Vercel Analytics + Speed Insights                             |                                                                                                                                   |
| Testing                  | **Vitest** (unit) + **Playwright** (E2E)                      |                                                                                                                                   |
| Code quality             | ESLint (flat config) + Prettier + Husky + lint-staged         |                                                                                                                                   |
| Hosting                  | **Vercel**                                                    | Preview deployments per branch                                                                                                    |

---

## 2. Product Offering (Data-Driven)

### 2.1 Package Categories

| Category (ID / EN)          | Slug         | Examples                                                                                                                                                             |
| --------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Umroh** / Umrah           | `umrah`      | Umroh Reguler 9 / 12 Hari, Umroh Plus Turki, Umroh Plus Dubai, Umroh Plus Aqsa (Yordania / Palestina), Umroh Ramadhan & I'tikaf 10 Malam Terakhir, Umroh Akhir Tahun |
| **Haji** / Hajj             | `hajj`       | Haji Khusus / Haji Plus (PIHK), Haji Furoda (Mujamalah visa)                                                                                                         |
| **Tour Halal** / Halal Tour | `halal-tour` | Turki, Uzbekistan (Jejak Imam Bukhari), Mesir + Aqsa, Jepang Muslim Friendly, Korea Muslim Friendly, Eropa Barat, Andalusia (Spanyol), Maroko                        |

### 2.2 Package Data Model (every package must support)

- Title, slug, category, short and long description (ID + EN)
- **Base currency** per package: `IDR` or `USD` (Hajj and some Umrah Plus packages are commonly priced in USD)
- **Room-type pricing**: Quad (sekamar ber-4), Triple, Double, plus optional Single upgrade
- **Child with bed / child no bed / infant** pricing
- Duration (days / nights), itinerary per day (ID + EN), cities
- **Hotels** per city: name, star rating, **distance to Masjidil Haram / Masjid Nabawi** (meters), photos
- **Airline**: carrier, direct vs transit, departure airport (CGK, SUB, KNO, UPG, etc.), baggage allowance
- Inclusions / exclusions (ID + EN): visa, ticket, hotel, meals (fullboard), muthawwif, Zamzam water, perlengkapan kit, insurance, city tour, train Haramain, etc.
- Tags: `Best Seller`, `Promo`, `VIP`, `Hemat`, `Ramadhan`, `Keluarga`
- **Departures** (see §2.3) linked to the package
- Required document checklist template (see §9.4)
- DP and installment rules (see §9.3)
- Cancellation / refund policy tiers (see §9.6)
- SEO fields, gallery, video URL

### 2.3 Departure (Keberangkatan) Model

Each package has multiple departures:

- Departure date and return date (Gregorian + Hijri shown)
- Flight numbers, departure airport, meeting point
- **Seat quota** (total), seats held, seats sold, **seats left** (computed atomically, see §8)
- Optional per-departure price override (early bird, last minute promo)
- Full payment deadline (default **H-45** before departure, configurable)
- Document deadline (default **H-60**, configurable)
- Manasik session schedule
- Assigned tour leader / muthawwif
- Status: `open` · `almost_full` (≤ 10 seats left, configurable) · `full` · `closed` · `departed` · `completed` · `cancelled`
- Waitlist enabled when full

> **Nothing is hardcoded** in page components. Packages, departures, hotels, airlines, prices, exchange rate, FAQs, testimonials, and policies are stored in Redis and managed from the Admin / Agency portals.

---

## 3. Brand & Design System

Color branding is taken from **https://dreamtour.co/** (extracted from its global CSS theme tokens in `/asset/v2/style.css`). Premium navy + gold palette, elegant serif headings, clean sans-serif body.

### 3.1 Color Tokens

| Token                 | Hex           | Usage                                                                             |
| --------------------- | ------------- | --------------------------------------------------------------------------------- |
| `--brand-navy`        | **`#1D2D4A`** | Primary: header (scrolled), primary buttons, headings, portal sidebar             |
| `--brand-navy-dark`   | `#121E32`     | Footer, hero overlays, pressed states, dark sections                              |
| `--brand-navy-mid`    | `#253A5E`     | Hover states, cards on dark backgrounds                                           |
| `--brand-navy-light`  | `#2E4A78`     | Active nav, links, gradients, info status                                         |
| `--brand-gold`        | **`#C8952A`** | Accent: main CTAs ("Pesan Sekarang", "Bayar DP"), badges, price highlights, icons |
| `--brand-gold-light`  | `#E8B44A`     | Gold hover, shimmer highlight, star ratings                                       |
| `--brand-gold-pale`   | `#FDF8EF`     | Soft gold tinted sections, selected package highlight in comparison               |
| `--surface-off-white` | `#F7F8FC`     | Page section backgrounds                                                          |
| `--surface-muted`     | `#F0F2F7`     | Cards, table stripes                                                              |
| `--border`            | `#DDE3EF`     | Borders, dividers                                                                 |
| `--text-strong`       | `#1A1A2E`     | Headings and body on light backgrounds                                            |
| `--text-muted`        | `#64748B`     | Secondary copy, captions                                                          |
| `--white`             | `#FFFFFF`     | Base background                                                                   |
| `--whatsapp`          | `#25D366`     | Floating WhatsApp button only                                                     |

Status colors (portal UI): success `#1E8449`, warning `#F59E0B`, danger `#C0392B`, info = `--brand-navy-light`.

Shadows and radius (from Dream Tour tokens): `--radius: 12px`, `--radius-lg: 20px`, `--shadow: 0 4px 24px rgba(29,45,74,.10)`, `--shadow-hover: 0 8px 48px rgba(29,45,74,.16)`, pill radius `50px` for nav and chips.

Wire these into Tailwind v4 via `@theme` in `globals.css` and map them to shadcn/ui variables (`--primary` = navy, `--accent` = gold, `--destructive` = danger, etc.).

### 3.2 Typography (same family pairing as Dream Tour)

- **Headings & prices:** **Playfair Display** (600 / 700), via `next/font/google`
- **Body / UI:** **Plus Jakarta Sans** (300 / 400 / 500 / 600 / 700)
- **Arabic text** (doa, ayat, greetings like "Labbaik Allahumma Labbaik"): **Amiri** or **Noto Naskh Arabic**, `dir="rtl"` on the element only
- Prices always use tabular numbers (`font-variant-numeric: tabular-nums`)

### 3.3 Design Principles

- **Premium, calm, trustworthy, spiritual**: navy dominant, gold used for CTAs, prices, and highlights only
- Mobile-first (most jamaah and their families browse on phones, often older users): minimum 44px tap targets, base font 16px+, high-contrast text, simple language
- Subtle Islamic geometric pattern (SVG, low opacity gold on navy) as section dividers and hero texture. No overuse
- Real photography: Masjidil Haram, Masjid Nabawi, Kaaba, Madinah, plus Halal Tour destinations. Use respectful imagery (no images of people's faces in prayer as close-ups without consent)
- WCAG 2.1 AA contrast. Gold text on white fails for small text: use gold only as a **background** with navy or white bold text, or for large display text / icons
- Skeleton loaders, empty states, and friendly error states for every data view
- Floating **WhatsApp button** (bottom-right) on all public pages with a pre-filled bilingual message including the current package name when on a package page
- Glass navbar: transparent over hero, becomes `rgba(255,255,255,.82)` with backdrop blur and navy text on scroll (matches Dream Tour's navbar behavior)
- **No em dashes (`—`) in any UI copy** and **no raw Unicode flag emojis** (use SVG flag icons for destinations and the language toggle)

### 3.4 Key UI Components

`PackageCard`, `CompareTray` (sticky bottom), `CompareTable`, `DepartureCalendar`, `SeatsLeftBar`, `RoomTypeSelector`, `JamaahForm`, `PriceSummary` (dual currency), `InstallmentTimeline`, `DocumentChecklist`, `UploadDropzone`, `VisaStatusTracker`, `ItineraryTimeline`, `HotelDistanceBadge`, `LicenseBadge`, `CurrencyToggle`, `LanguageToggle`, `CountdownTimer`, `PortalShell` (collapsible sidebar + mobile bottom nav).

### 3.5 Animation & Motion Guidelines (Recommended)

Elegant and calm, never flashy. Durations 200 to 600ms, easing `cubic-bezier(.4,0,.2,1)`. All animations disabled or reduced under `prefers-reduced-motion`.

| Where                    | Animation                                                                                                                                                                                                                                                      |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Hero**                 | Slow **Ken Burns** zoom (12 to 20s loop) on Masjidil Haram / Nabawi imagery, cross-fading between 3 to 4 slides; headline words **fade-up with stagger**; optional connection-aware looping muted video (falls back to image on slow / data-saver connections) |
| **Hero texture**         | Gold Islamic geometric SVG pattern with very slow parallax on scroll                                                                                                                                                                                           |
| **Navbar**               | Smooth transparent → glass transition on scroll; dropdown fade + slide 8px                                                                                                                                                                                     |
| **Section reveals**      | Fade-up + slight scale (0.98 → 1) on scroll into view, staggered children (`whileInView`, `once: true`)                                                                                                                                                        |
| **Trust counters**       | Count-up numbers ("12.000+ Jamaah Diberangkatkan", "15 Tahun Pengalaman") when visible                                                                                                                                                                         |
| **Package cards**        | Lift on hover (translateY -4px + `--shadow-hover`), image slow zoom, gold underline sweep on title                                                                                                                                                             |
| **Primary CTA**          | Subtle **gold shimmer** sweep every few seconds on "Pesan Sekarang" / "Bayar DP"                                                                                                                                                                               |
| **Seats left bar**       | Animated fill on mount; gentle pulse on the "Sisa 5 Kursi" badge when ≤ 10 seats                                                                                                                                                                               |
| **Compare tray**         | Slides up from bottom when the first package is added; package thumbnails pop in with spring                                                                                                                                                                   |
| **Compare table**        | Sticky header, column highlight on hover, "best value" cells softly glow gold                                                                                                                                                                                  |
| **Departure calendar**   | Month change slide transition; dates with seats show gold dot                                                                                                                                                                                                  |
| **Booking wizard**       | Step indicator progress line animates between steps; step content slides horizontally (`AnimatePresence`)                                                                                                                                                      |
| **Seat hold countdown**  | Circular countdown ring; turns warning color in the last 2 minutes                                                                                                                                                                                             |
| **Payment success**      | Checkmark draw (SVG stroke animation) + soft confetti in gold and navy (once, not looping)                                                                                                                                                                     |
| **Installment timeline** | Progress line fills to the current paid installment; paid nodes turn gold with check                                                                                                                                                                           |
| **Document upload**      | Upload progress bar, then checkmark morph; status chip color transitions (Uploaded → Reviewing → Approved)                                                                                                                                                     |
| **Visa tracker**         | Stepper nodes light up sequentially                                                                                                                                                                                                                            |
| **Itinerary**            | Vertical timeline drawing as you scroll, day cards fade in                                                                                                                                                                                                     |
| **Portal sidebar**       | Width transition 244px ↔ 68px icon rail with tooltips                                                                                                                                                                                                          |
| **Page transitions**     | Light fade between routes (no heavy route animations)                                                                                                                                                                                                          |

---

## 4. Information Architecture / Sitemap

### 4.1 Public Marketing Site (localized pathnames)

| ID path                                                                     | EN path                                               | Page                                                                                                                                                                                           |
| --------------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/id`                                                                       | `/en`                                                 | Home                                                                                                                                                                                           |
| `/id/paket`                                                                 | `/en/packages`                                        | All packages (filter by category, month, budget, airline, departure city, hotel star, duration, base currency)                                                                                 |
| `/id/paket/umroh`                                                           | `/en/packages/umrah`                                  | Umrah listing                                                                                                                                                                                  |
| `/id/paket/haji`                                                            | `/en/packages/hajj`                                   | Hajj listing                                                                                                                                                                                   |
| `/id/paket/tour-halal`                                                      | `/en/packages/halal-tour`                             | Halal Tour listing                                                                                                                                                                             |
| `/id/paket/[slug]`                                                          | `/en/packages/[slug]`                                 | Package detail: gallery, highlights, itinerary, hotels with distance, airline, inclusions, departures calendar with seats left, room-type pricing, policies, FAQ, reviews, sticky booking card |
| `/id/bandingkan`                                                            | `/en/compare`                                         | **Package comparison** (up to 4 packages; shareable URL `?p=slug1,slug2,slug3`)                                                                                                                |
| `/id/jadwal-keberangkatan`                                                  | `/en/departures`                                      | Calendar / list of all upcoming departures with seats left                                                                                                                                     |
| `/id/pesan/[departureId]`                                                   | `/en/book/[departureId]`                              | **Seat booking wizard**                                                                                                                                                                        |
| `/id/checkout/[bookingId]`                                                  | `/en/checkout/[bookingId]`                            | DP / full payment checkout                                                                                                                                                                     |
| `/id/tabungan-umroh`                                                        | `/en/umrah-savings`                                   | Umrah savings plan (see §10)                                                                                                                                                                   |
| `/id/manasik`                                                               | `/en/manasik`                                         | Manasik guide: Umrah & Hajj step by step (video + text + doa in Arabic, Latin, translation)                                                                                                    |
| `/id/tentang`                                                               | `/en/about`                                           | About, licenses (PPIU / PIHK numbers), legal documents, office photos, team                                                                                                                    |
| `/id/testimoni`                                                             | `/en/testimonials`                                    | Video and text testimonials, gallery per departure                                                                                                                                             |
| `/id/galeri`                                                                | `/en/gallery`                                         | Photo / video gallery                                                                                                                                                                          |
| `/id/artikel`                                                               | `/en/articles`                                        | Blog: tips umroh, persiapan haji, wisata halal                                                                                                                                                 |
| `/id/faq`                                                                   | `/en/faq`                                             | FAQ                                                                                                                                                                                            |
| `/id/kontak`                                                                | `/en/contact`                                         | Contact form, office address map, WhatsApp, office hours                                                                                                                                       |
| `/id/cek-booking`                                                           | `/en/check-booking`                                   | Public booking status lookup by booking code + phone (limited info)                                                                                                                            |
| `/id/kebijakan-privasi`, `/id/syarat-ketentuan`, `/id/kebijakan-pembatalan` | `/en/privacy`, `/en/terms`, `/en/cancellation-policy` | Legal pages (UU PDP aligned)                                                                                                                                                                   |

### 4.2 Home Page Sections

1. Announcement bar (promo / next departure)
2. Hero with search widget (category, month, departure city, budget) + trust line (license number, years, jamaah served)
3. Category tiles: Umroh · Haji · Tour Halal
4. Upcoming departures carousel with seats left
5. Featured packages (best seller / promo)
6. "Why us": license badges (PPIU / PIHK, IATA if any), Kemenag verified, direct flights, hotels near Haram, experienced muthawwif, transparent installments
7. How it works: Compare → Book Seat → Pay DP / Installments → Upload Documents → Depart
8. Installment calculator (pick package + room type → shows DP and monthly installments in IDR / USD)
9. Hotels distance showcase (Makkah / Madinah)
10. Testimonials (video first) + Google rating
11. Manasik & articles preview
12. FAQ (top 8)
13. Final CTA + WhatsApp consultation

### 4.3 Auth Pages

`/id/masuk` ↔ `/en/login`, `/id/daftar` ↔ `/en/register`, `/id/lupa-password` ↔ `/en/forgot-password`, `/id/reset-password` ↔ `/en/reset-password`, `/id/verifikasi-email` ↔ `/en/verify-email`. Staff login uses the same page; redirect by role after login. Show 1-click demo login cards locally (hidden in production unless `ENABLE_DEMO_LOGIN=true`).

### 4.4 Jamaah Portal: `/portal/*`

| ID                      | EN                  | Content                                                                                                                                                              |
| ----------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/portal`               | `/portal`           | Dashboard: next departure countdown (Gregorian + Hijri), outstanding balance, next installment due, document completion %, visa status, announcements                |
| `/portal/pesanan`       | `/portal/bookings`  | Bookings list & detail: departure, room type, jamaah list, price breakdown                                                                                           |
| `/portal/pembayaran`    | `/portal/payments`  | Installment schedule timeline, pay now (Xendit), payment history, downloadable receipts (PDF)                                                                        |
| `/portal/jamaah`        | `/portal/travelers` | Family / group members: personal data per jamaah (name as in passport, NIK, DOB, gender, mahram / family relation, phone, emergency contact, clothing size for kit)  |
| `/portal/dokumen`       | `/portal/documents` | **Document checklist per jamaah**: upload passport, KTP, KK, photo, vaccine certificate, buku nikah / akta lahir when needed; status and rejection reason; re-upload |
| `/portal/visa`          | `/portal/visa`      | Visa status tracker + download e-visa PDF once issued by agency                                                                                                      |
| `/portal/keberangkatan` | `/portal/trip`      | Itinerary, flight info, hotel info, rooming (room number / roommates once assigned), meeting point, tour leader contact, packing list, e-ID card with QR (PDF)       |
| `/portal/manasik`       | `/portal/manasik`   | Manasik schedule, attendance, materials                                                                                                                              |
| `/portal/perlengkapan`  | `/portal/kit`       | Perlengkapan kit status (koper, ihram / mukena, buku doa, seragam): pending / ready / collected                                                                      |
| `/portal/profil`        | `/portal/profile`   | Profile, password, language & currency preference, UU PDP data export and deletion request                                                                           |

### 4.5 Agency Portal: `/agency/*` (staff, role-gated)

| ID                      | EN                    | Content                                                                                                                                              | Roles                  |
| ----------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `/agency`               | `/agency`             | Ops dashboard: today's tasks, upcoming departures, seats sold vs quota, documents pending review, overdue installments                               | all staff              |
| `/agency/keberangkatan` | `/agency/departures`  | Departures list, seats, status, waitlist, close sales, per-departure jamaah list                                                                     | cs, admin              |
| `/agency/pesanan`       | `/agency/bookings`    | Booking management, manual booking (walk-in / phone / WhatsApp), change room type, transfer departure, cancel with policy calculation                | cs, admin              |
| `/agency/jamaah`        | `/agency/travelers`   | Jamaah CRM: search, filters, notes, history, tags (repeat customer, VIP, elderly / wheelchair assist)                                                | cs, documents, admin   |
| `/agency/dokumen`       | `/agency/documents`   | **Document verification queue**: preview (image / PDF), approve, reject with reason, passport expiry check, bulk download per departure (ZIP)        | documents, admin       |
| `/agency/visa`          | `/agency/visa`        | Visa pipeline per departure: ready to submit → submitted → issued → upload e-visa per jamaah (bulk)                                                  | documents, admin       |
| `/agency/pembayaran`    | `/agency/payments`    | Invoices & installments ledger, record manual payment (bank transfer / cash) with proof upload and audit note, refunds, Sync from Xendit, CSV export | finance, admin         |
| `/agency/manifest`      | `/agency/manifest`    | Flight manifest & rooming list builder (drag jamaah into rooms respecting gender / family rules), export Excel / PDF                                 | cs, documents, admin   |
| `/agency/manasik`       | `/agency/manasik`     | Manasik sessions, attendance check-in by QR                                                                                                          | cs, tour_leader, admin |
| `/agency/perlengkapan`  | `/agency/kit`         | Kit inventory & distribution per jamaah                                                                                                              | cs, admin              |
| `/agency/tour-leader`   | `/agency/tour-leader` | Tour leader view: assigned departures, jamaah list with emergency contacts & medical notes, attendance on the trip, announcements to group           | tour_leader, admin     |
| `/agency/leads`         | `/agency/leads`       | Inquiries from contact form, WhatsApp clicks, installment calculator leads; status pipeline                                                          | cs, admin              |

### 4.6 Admin Portal: `/admin/*` (owner / super admin only)

| ID                     | EN                     | Content                                                                                                                                                                                                |
| ---------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/admin`               | `/admin`               | Business KPIs: revenue (IDR, with USD equivalent), outstanding receivables, seats sold per departure, conversion funnel (view → compare → hold → DP → paid in full), revenue by category, top packages |
| `/admin/paket`         | `/admin/packages`      | Package CRUD (ID + EN content), hotels, airlines, itinerary editor, inclusions, room-type pricing, base currency, document checklist template, DP / installment rules, policy                          |
| `/admin/keberangkatan` | `/admin/departures`    | Departure CRUD, quotas, price overrides, deadlines                                                                                                                                                     |
| `/admin/kurs`          | `/admin/exchange-rate` | **USD ↔ IDR exchange rate** (manual rate with effective date + history; optional auto-fetch suggestion with admin approval)                                                                            |
| `/admin/promo`         | `/admin/promos`        | Promo codes, early bird, group discount (e.g., 10+ jamaah), referral / agent codes                                                                                                                     |
| `/admin/staff`         | `/admin/staff`         | Staff accounts and roles (cs, documents, finance, tour_leader, admin)                                                                                                                                  |
| `/admin/cms`           | `/admin/cms`           | Home sections, banners, testimonials, FAQ, articles, manasik content, legal pages (side-by-side ID & EN editor)                                                                                        |
| `/admin/pengaturan`    | `/admin/settings`      | Business profile, license numbers (PPIU / PIHK), bank accounts, WhatsApp number, office address, hold duration, default deadlines, reminder schedule, demo data seed / reset                           |
| `/admin/audit`         | `/admin/audit`         | Audit log: every payment change, document decision, booking change, price change (who, when, before / after)                                                                                           |
| `/admin/backup`        | `/admin/backup`        | Backup history, trigger manual backup                                                                                                                                                                  |

Admin also has full access to every Agency Portal page.

**Portal shell (all 3 portals):** Desktop (≥ 768px) collapsible left sidebar (244px ↔ 68px icon rail with tooltips, state persisted). Mobile (< 768px) fixed bottom navigation bar with horizontal scroll for all links. Zero horizontal overflow at 375px.

---

## 5. Internationalization & Currency (CRITICAL REQUIREMENT)

### 5.1 The Problem We Must Avoid

The language toggle must **never reset** when the user navigates to another page, reloads, opens a new tab, logs in / out, goes through checkout, or returns from Xendit. The same applies to the **IDR / USD currency toggle**.

### 5.2 Required Language Implementation

- `next-intl` with `localePrefix: "always"`: every route lives under `/id/...` or `/en/...`; **default locale `id`**
- **Localized pathnames** (`/id/paket` ↔ `/en/packages`); the toggle maps the **current page** to its equivalent in the other language (including dynamic slugs and query strings like `?p=` on compare)
- Persist choice in `NEXT_LOCALE` cookie (1 year, `SameSite=Lax`); middleware redirects `/` and unprefixed paths using cookie → `Accept-Language` → `id`
- Use **only** the locale-aware `Link`, `redirect`, `useRouter`, `usePathname` from `@/i18n/navigation`. ESLint rule bans importing `next/link` and `next/navigation` navigation helpers directly
- Xendit `success_redirect_url` / `failure_redirect_url`, email links, and auth redirects include the user's locale
- Logged-in users have `preferredLocale` saved in profile; emails sent in that language
- `<html lang>` always matches the active locale
- All UI strings in `messages/id.json` and `messages/en.json`; content entities store `{ id: string; en: string }` fields
- Unit test ensures both message files have identical keys

### 5.3 Required Currency Implementation

- Toggle **IDR | USD** in the header next to the language toggle; persisted in `TL_CURRENCY` cookie (1 year) and in the user profile. Default: `IDR` for `id` locale, `USD` for `en` locale **only on first visit** (after that, the user's explicit choice wins)
- Each package has a **base currency** (IDR or USD). The other currency is computed with the **admin-managed exchange rate** (§4.6)
- Display rules: IDR → `Rp 35.500.000` (dot thousand separators, no decimals); USD → `US$ 2,150` (comma separators, round to whole dollars on marketing pages, 2 decimals on invoices). Converted values show a small "≈" and a tooltip with the rate and its effective date
- **Payment charging:** Xendit invoices are always created in **IDR**. For USD-based packages, the IDR amount is calculated using the exchange rate **at invoice creation** and the rate is **locked and stored on the invoice** (`fxRate`, `fxRateDate`). Receipts show both the USD price and the IDR amount paid
- Store all money as **integers** (IDR in rupiah, USD in cents). No floating point math
- Booking stores the **booking-time price snapshot** in the base currency; later price changes do not affect existing bookings

### 5.4 Acceptance Tests (Playwright, must pass)

1. Switch to EN on home → navigate through packages → package detail → compare → booking wizard → checkout → portal: every page stays EN
2. Reload and open a new tab: still EN
3. Log out and log back in: still EN
4. Return from Xendit (simulator) to the success page: still EN
5. Switch currency to USD on home → navigate to 5 pages and reload: prices remain USD
6. Toggling language on `/id/paket/umroh-plus-turki-12-hari` lands on `/en/packages/umroh-plus-turki-12-hari`
7. Compare page with `?p=a,b,c` keeps the query after language toggle

---

## 6. Roles & Permissions

| Role          | Access                                                                                        |
| ------------- | --------------------------------------------------------------------------------------------- |
| `jamaah`      | Own account, own bookings, own family members, own documents, own payments                    |
| `cs`          | Bookings, departures (read + manage seats), jamaah CRM, leads, manifest, manasik, kit         |
| `documents`   | Documents queue, visa pipeline, jamaah data (read), manifest                                  |
| `finance`     | Payments, invoices, refunds, manual payments, exports                                         |
| `tour_leader` | Only assigned departures: jamaah list, emergency info, manasik attendance, trip announcements |
| `admin`       | Everything, including Admin Portal                                                            |

- Enforce on the server in every Server Action and Route Handler (never only in UI)
- **Row-level ownership**: a jamaah requesting another account's booking, document, invoice, or file gets `403`
- Staff permission checks via a single `can(user, action, resource)` helper with unit tests

---

## 7. Authentication (Email + Password, Built In-App)

- Register with name, email, WhatsApp number, password (min 8 chars, letter + number). Email verification with single-use token (24h TTL)
- `bcryptjs` cost 12; login rate limit (5 / 15 min per IP + email)
- Sessions: random 32-byte ID in `HttpOnly`, `Secure`, `SameSite=Lax` cookie; stored in Redis with 30-day sliding TTL; multi-device listing and "log out all devices"
- Password reset with single-use token (1h TTL), revoke all sessions on reset
- Staff accounts are created by admin only (no public staff signup); staff must change password on first login
- Guest checkout allowed in the booking wizard with **instant account creation** (email + password set during step 4), so the jamaah can immediately access the portal to upload documents
- Optional (suggested later): WhatsApp OTP login for older jamaah

---

## 8. Data Layer: Upstash Redis (Sole Data Store)

### 8.1 Principles

- Repository pattern: `src/server/repositories/*` is the **only** place that talks to Redis. Pages and actions call services, services call repositories
- Every entity validated with Zod on read and write
- JSON values for entities, Sets / Sorted Sets for indexes, Lua scripts for atomic multi-key operations
- Local zero-config mode: if Redis env vars are missing, use an **in-memory store** that implements the same interface, auto-seeded with demo data. Same for Xendit (local simulator) and Resend (log email links to console)

### 8.2 Key Schema (starting point; extend as needed)

```
tl:package:{id}                      JSON Package
tl:package:slug:{slug}               → id
tl:packages:all                      ZSET (score = sort order)
tl:packages:cat:{category}           ZSET
tl:departure:{id}                    JSON Departure
tl:departures:package:{packageId}    ZSET (score = departure timestamp)
tl:departures:upcoming               ZSET (score = departure timestamp)
tl:seats:{departureId}               HASH { quota, held, sold }
tl:hold:{holdId}                     JSON Hold (TTL = hold duration)
tl:holds:departure:{departureId}     ZSET (score = expiresAt)
tl:waitlist:{departureId}            ZSET (score = createdAt)
tl:booking:{id}                      JSON Booking (price snapshot, room type, jamaah ids, status)
tl:booking:code:{code}               → id   (human code, e.g. TL-UMR-2702-8K3D)
tl:bookings:user:{userId}            ZSET
tl:bookings:departure:{departureId}  SET
tl:jamaah:{id}                       JSON Jamaah (sensitive fields encrypted, see §11)
tl:jamaah:user:{userId}              SET
tl:doc:{id}                          JSON Document (type, blob path, status, reviewer, reason)
tl:docs:jamaah:{jamaahId}            SET
tl:docs:queue                        ZSET (pending review, score = uploadedAt)
tl:visa:{jamaahId}:{departureId}     JSON Visa status
tl:invoice:{id}                      JSON Invoice (kind: dp | installment | full | addon, amountIdr, baseCurrency, baseAmount, fxRate, xenditId, status, dueAt)
tl:invoices:booking:{bookingId}      ZSET (score = dueAt)
tl:invoices:due                      ZSET (unpaid, score = dueAt)
tl:invoice:xendit:{xenditId}         → invoiceId
tl:webhook:processed:{eventKey}      "1" (TTL 7 days, idempotency)
tl:payment:{invoiceId}:confirmed     "1" (SET NX, idempotent confirmation)
tl:fx:current                        JSON { rate, effectiveAt, setBy }
tl:fx:history                        ZSET
tl:promo:{code}                      JSON
tl:user:{id}                         JSON User
tl:user:email:{email}                → id
tl:session:{sid}                     JSON Session (TTL 30d sliding)
tl:sessions:user:{userId}            SET
tl:token:verify:{token}              userId (TTL 24h)
tl:token:reset:{token}               userId (TTL 1h)
tl:lead:{id}                         JSON Lead
tl:manasik:{id}                      JSON Session
tl:room:{departureId}:{roomNo}       JSON Room (type, gender, jamaah ids)
tl:kit:{jamaahId}                    JSON Kit status
tl:audit                             ZSET (score = timestamp) → JSON entries
tl:settings                          JSON Business settings
tl:cms:{key}                         JSON bilingual content
tl:backup:{id}                       JSON metadata
```

### 8.3 Seat Concurrency (Zero Overbooking)

- `holdSeats(departureId, count, roomType)` runs a **Lua script**: checks `quota - held - sold >= count`, increments `held`, creates `tl:hold:{id}` with TTL (default **15 minutes**, configurable) all atomically
- Releasing a hold (expiry, cancel) decrements `held` atomically. Because Redis TTL deletes the hold key silently, also track holds in `tl:holds:departure:{id}` and **lazily reconcile** expired holds on every seat read plus in the maintenance cron
- On DP payment confirmed: Lua script moves `held → sold` for that hold
- A payment that arrives **after** its hold expired: if seats are still available, confirm and convert; otherwise mark booking `needs_review`, notify staff, and offer move to another departure or full refund
- Rooming constraints: quad / triple / double are sold per **person**; the rooming list builder (agency) assigns rooms later

### 8.4 Durability

- Daily sanitized backup (no password hashes, no session tokens, sensitive jamaah fields stay encrypted) to Vercel Blob via cron
- Manual "Backup now" in Admin

---

## 9. Core Feature Flows

### 9.1 Package Comparison (`/bandingkan` · `/compare`)

- "Bandingkan / Compare" checkbox on every package card and detail page → adds to **sticky Compare Tray** (max 4, persisted in `localStorage` and synced to URL)
- Comparison table rows (grouped, sticky first column):
  - Price from (per room type: quad / triple / double) in the active currency
  - Duration, departure city, nearest departure dates + seats left
  - Airline, direct / transit, baggage
  - Makkah hotel (stars, distance to Masjidil Haram), Madinah hotel (stars, distance to Nabawi), or destination hotels for Halal Tour
  - Number of nights in Makkah / Madinah / plus destination
  - Inclusions (visa, meals, muthawwif, train Haramain, city tours, Zamzam, kit, insurance) as check / cross icons
  - DP amount and installment availability ("Cicilan mulai Rp X / bulan")
  - Cancellation policy summary
  - Rating & review count
- "Best value" highlights: lowest price, closest hotel, direct flight (gold glow)
- Mobile: horizontal swipeable columns with sticky row labels; "Show differences only" toggle
- Each column has "Pilih Keberangkatan / Choose Departure" CTA → booking wizard
- Shareable link + "Kirim ke WhatsApp" button

### 9.2 Seat Booking Wizard (`/pesan/[departureId]` · `/book/[departureId]`)

URL-synced steps (refresh-safe):

1. **Departure & room**: confirm departure (date, Hijri date, seats left), choose number of jamaah per room type (e.g., 2 × Double, or 4 × Quad), children / infants
2. **Seat hold**: atomic hold created → countdown timer visible for the rest of the wizard
3. **Jamaah details**: one form per jamaah (name exactly as passport, gender, DOB, NIK, phone, relation to booker / mahram relation, passport number & expiry if available, special needs: wheelchair, elderly, diet, medical notes). Warn if passport expiry is less than the required validity (default **8 months** after departure date, configurable per package) and suggest renewal
4. **Add-ons & promo**: single room upgrade, extra nights, wheelchair service, premium kit, insurance upgrade; promo / referral code; group discount auto-applied
5. **Account**: login or instant registration (guest)
6. **Payment plan**: choose **Bayar DP** (default) or **Bayar Lunas** (full payment, optional discount); show full installment schedule preview (dates and amounts in both currencies); accept terms & cancellation policy (checkbox)
7. **Checkout** → Xendit invoice for the DP (or full) amount

After DP is paid: booking `confirmed`, seats `sold`, confirmation email + WhatsApp link, `.ics` calendar file for departure and manasik, and portal shows the document checklist immediately.

### 9.3 DP & Installment Payments (Xendit)

- **DP rule per package** (admin-configurable): fixed amount per jamaah (e.g., `Rp 5.000.000` for Umrah, `US$ 5,000` for Haji Khusus) or percentage of total
- **Installments (cicilan)**: remaining balance split into monthly installments from the month after DP until the **full payment deadline** (default H-45). Number of installments computed automatically (max configurable, e.g., 12). Last installment absorbs rounding remainder
- Jamaah can also **pay any extra amount early** ("Bayar Sebagian / Pay Partial") or settle in full at any time; the schedule recalculates
- Each installment = one Xendit invoice created **on demand** when the jamaah clicks "Bayar" (or auto-created by cron 7 days before due date), with `expiry` aligned to due date
- Payment methods: QRIS, VA (BCA, BNI, BRI, Mandiri, Permata, BSI), e-wallets, cards. Orders above the QRIS limit automatically exclude QRIS
- Webhook `/api/webhooks/xendit`: verify `x-callback-token` with **constant-time comparison**, idempotency key stored 7 days, `SET NX` confirmation lock, update invoice and booking balance, write audit log, send receipt email
- Fallback: "Cek Status Pembayaran" button polls Xendit `GET /v2/invoices/{id}` in case the webhook is delayed
- **Manual payments** (bank transfer to agency account, cash at office): finance records with proof upload + audit note; jamaah can also **upload transfer proof** for finance to verify
- **Overdue handling**: reminders at H-7, H-3, H-1, due day, and +3 days overdue; after grace period (configurable), booking flagged `overdue` for staff follow-up (no automatic cancellation without staff action)
- **Receipts**: bilingual PDF with booking code, jamaah names, base currency amount, IDR paid, locked FX rate, payment method, remaining balance
- Booking statuses: `held` · `pending_dp` · `confirmed` · `installment` · `paid_in_full` · `overdue` · `needs_review` · `cancelled` · `refunded` · `departed` · `completed`
- **Local simulator** when `XENDIT_SECRET_KEY` is empty: `/checkout-simulator/[invoiceId]` with buttons "Simulate QRIS", "Simulate BCA VA", "Simulate Expired" that run the **real webhook processor**

### 9.4 Jamaah Portal: Passport & Visa Uploads

- **Document checklist template per package category** (configurable in Admin). Default:
  - **Umrah:** Passport (bio page scan), Pas foto 4x6 white background (80% face), KTP, Kartu Keluarga, Meningitis vaccine certificate (ICV / Kartu Kuning) when required by current regulation, Buku Nikah (married couples) or Akta Lahir (children traveling with parents)
  - **Hajj:** all Umrah documents + additional documents required by the agency / regulation (e.g., health certificate), configurable
  - **Halal Tour:** Passport, photo, KTP, plus destination visa docs (bank statement, employment letter, etc.) if the destination requires a visa
- Upload: drag & drop or phone camera capture; accept JPG / PNG / PDF up to 10 MB; client-side image compression; show preview
- **Photo check helper**: warn if image is too small or not portrait ratio (suggestion: background check later)
- **Passport checks**: capture passport number, issue date, expiry, place of issue; auto-warn if expiry is less than the required validity; name must match booking name
- Status per document: `missing` → `uploaded` → `in_review` → `approved` | `rejected` (with reason, e.g., "Foto buram", "Paspor kurang dari 8 bulan"). Re-upload resets to `uploaded`
- Completion % per jamaah and per booking; deadline countdown (H-60 default) with reminders
- **Visa tracker** per jamaah: `waiting_documents` → `ready_to_submit` → `submitted` → `issued` | `rejected`. Agency uploads the e-visa PDF (bulk upload per departure matching file names to passport numbers), jamaah downloads it in the portal and receives an email
- Physical passport handover tracking (if the agency collects physical passports): `with_jamaah` → `received_by_agency` → `returned`

### 9.5 Trip Preparation

- Manasik sessions (online / offline), attendance by QR, materials download
- Perlengkapan kit tracking and pickup scheduling
- Rooming list & flight manifest (agency) → jamaah sees room assignment and roommates' first names only
- E-ID card PDF with QR (name, photo, booking code, departure, tour leader phone, hotel addresses in Arabic and Latin)
- Digital itinerary with prayer-friendly schedule, hotel addresses, emergency contacts (agency, KJRI Jeddah / KBRI Riyadh numbers stored in CMS)

### 9.6 Cancellation, Changes & Refunds

- Policy tiers per package (configurable), e.g.: > H-90 refund total paid minus admin fee; H-90 to H-45 forfeit DP; < H-45 forfeit per non-refundable costs (ticket, visa, hotel)
- Staff-initiated: cancel booking (system computes refundable amount per policy, staff can override with audit note), change room type (price diff → new invoice or credit), **transfer to another departure** (seat moved atomically)
- Refunds recorded by finance (manual bank transfer) with proof upload
- Name change / jamaah replacement allowed before visa submission (configurable fee)

### 9.7 Scheduled Jobs (GitHub Actions, Vercel Hobby friendly)

All cron routes are `GET /api/cron/*`, protected with `Authorization: Bearer ${CRON_SECRET}` (constant-time compare, `500` if `CRON_SECRET` missing in production). `vercel.json` contains **no `crons` block**. Provide `.github/workflows/cron-jobs.yml` that calls them with secrets `APP_URL` and `CRON_SECRET`, plus `workflow_dispatch` with a job selector (`all` or a single job) for manual testing, and skip gracefully (exit 0) when secrets are not set yet.

| Route                          | Schedule (UTC)                 | Purpose                                                                                                                                                                    |
| ------------------------------ | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/api/cron/maintenance`        | every 15 min (`*/15 * * * *`)  | Reconcile expired seat holds, expire stale pending invoices, update departure status (`almost_full`, `full`, `departed`, `completed`), promote waitlist when seats free up |
| `/api/cron/payment-reminders`  | daily `0 1 * * *` (08:00 WIB)  | Create upcoming installment invoices (H-7), send H-7 / H-3 / H-1 / due / overdue reminders, flag overdue bookings                                                          |
| `/api/cron/document-reminders` | daily `0 2 * * *` (09:00 WIB)  | Remind incomplete documents before deadline, passport expiry warnings, notify staff of review queue size                                                                   |
| `/api/cron/trip-reminders`     | daily `0 3 * * *` (10:00 WIB)  | Manasik reminders, H-7 / H-1 departure reminders with checklist                                                                                                            |
| `/api/cron/backup`             | daily `0 20 * * *` (03:00 WIB) | Sanitized Redis backup to Vercel Blob                                                                                                                                      |

README must explain: setting `CRON_SECRET` in Vercel, adding `APP_URL` + `CRON_SECRET` as GitHub Actions secrets, testing via "Run workflow", and the alternative of using cron-job.org.

---

## 10. Recommended Extra Features (Best-Practice Suggestions)

1. **Installment calculator** on home and package pages (also captures leads with WhatsApp number)
2. **Tabungan Umroh (Umrah Savings Plan)**: jamaah saves monthly toward a future package with no departure chosen yet; balance converts into DP when they book. Ledger in portal
3. **Trust & legality block**: PPIU / PIHK license numbers, Kemenag verification link (SISKOPATUH), company legal documents, office address with Google Maps, IATA / ASITA / AMPHURI / HIMPUH membership badges (editable in Admin, shown only if filled)
4. **"Paket 5 Pasti" transparency checklist** (pasti travelnya berizin, pasti jadwalnya, pasti terbangnya, pasti hotelnya, pasti visanya) on package pages, a common Kemenag consumer-protection message in Indonesia
5. **Departure calendar** with seats left and price per date
6. **Waitlist** for full departures with automatic notification when seats open
7. **Group & family booking**: one booker for multiple jamaah, group discount for 10+, company / majelis taklim group leader ("Ketua Rombongan") view
8. **Referral / agent (mitra) codes**: track bookings referred by individuals or local agents, commission report in Admin (manual payout)
9. **Badal Umroh / Badal Haji** inquiry form (service on behalf of deceased or unable family members)
10. **Live seats & social proof**: "12 orang melihat paket ini" style is NOT recommended (feels manipulative for religious products); use honest "Sisa X kursi" and recent bookings count only
11. **Doa & manasik library** with Arabic, Latin transliteration, and translation (ID / EN), offline-friendly (PWA cache)
12. **PWA** (installable, offline itinerary and documents list) for use during the trip with weak signal
13. **WhatsApp notifications**: start with click-to-chat links and pre-filled messages; architecture ready for a WhatsApp Business API provider later (interface `NotificationChannel` with `email` and `whatsapp` implementations)
14. **Reviews after trip**: post-trip review request email, verified-jamaah badge, photo uploads (moderated)
15. **Elderly-friendly mode**: larger text toggle in portal, simple language, clear status colors
16. **Prayer times & Qibla** widget on trip page (computed client-side; for Makkah / Madinah during the trip)
17. **SEO landing pages** for high-intent searches: "Umroh Ramadhan 2027", "Umroh Plus Turki", "Haji Furoda", "Tour Halal Jepang", with departures embedded
18. **Analytics funnel** in Admin: package views → compare → hold → DP → paid in full; abandoned holds list for CS follow-up (with consent)
19. **Corporate / institution inquiries** (company Umrah rewards, majelis taklim groups) form → leads pipeline
20. **Announcement broadcast** from agency to all jamaah of a departure (portal + email)

---

## 11. Security & Compliance

- **UU PDP (Law No. 27/2022)** compliance: privacy policy, explicit consent checkbox for processing passport / ID data, purpose limitation, data export (JSON) and deletion request from portal, retention policy (configurable, e.g., delete documents X months after return)
- **Sensitive data encryption**: NIK, passport number, and medical notes encrypted at application level with **AES-256-GCM** (`DATA_ENCRYPTION_KEY`); only decrypted for authorized roles
- **Document files**: stored in Vercel Blob under random unguessable paths, **never linked publicly**; served only through `/api/files/[docId]` which checks session + ownership / role and streams the file with `Cache-Control: private, no-store`. Log every staff view in the audit log
- Upload validation: MIME sniffing (magic bytes), size limits, image re-encoding to strip EXIF / GPS, rate limit uploads
- Security headers: CSP, HSTS, X-Frame-Options `SAMEORIGIN`, X-Content-Type-Options `nosniff`, Referrer-Policy, Permissions-Policy
- CSRF protection via Server Actions origin checks; all mutations validated with Zod
- Xendit webhook token verification (constant-time), idempotency, amount verification against stored invoice
- Rate limiting on auth, seat holds, uploads, promo validation, contact forms
- Audit log for all money, document, booking, and price changes
- No secrets in client bundles; `server-only` imports for server modules

---

## 12. SEO, Performance & Accessibility

- SSR / ISR for marketing pages; package and departure pages revalidated on admin changes (`revalidateTag`)
- `generateMetadata` per locale with `alternates.languages` (hreflang `id-ID`, `en`), canonical URLs
- JSON-LD: `TravelAgency`, `Product` / `Offer` for packages (price in base currency), `Event`-like structured data for departures where valid, `FAQPage`, `BreadcrumbList`, `Review`
- Dynamic Open Graph images per package (title, price from, departure date, brand colors)
- `sitemap.xml` (both locales) and `robots.txt`
- `next/image` with AVIF / WebP, blur placeholders, responsive sizes; hero video only on fast connections
- Lighthouse targets: Performance ≥ 90 mobile, Accessibility ≥ 95, SEO 100
- Keyboard navigation, focus rings, ARIA labels on toggles, accessible comparison table (`<table>` with scoped headers)

---

## 13. Project Structure

```
travellab/
├── .github/workflows/cron-jobs.yml
├── messages/                      # id.json, en.json
├── public/                        # images, hero media, patterns, icons, manifest assets
├── scripts/                       # seed.ts, backup helpers
├── src/
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── (marketing)/       # home, paket, bandingkan, jadwal, tentang, testimoni, artikel, faq, kontak, legal
│   │   │   ├── (booking)/         # pesan/[departureId], checkout/[bookingId]
│   │   │   ├── (auth)/            # masuk, daftar, lupa-password, reset-password, verifikasi-email
│   │   │   ├── portal/            # Jamaah Portal (shared shell)
│   │   │   ├── agency/            # Agency Portal (shared shell, role-gated)
│   │   │   └── admin/             # Admin Portal (shared shell, admin only)
│   │   ├── api/
│   │   │   ├── webhooks/xendit/
│   │   │   ├── cron/              # maintenance, payment-reminders, document-reminders, trip-reminders, backup
│   │   │   ├── files/[docId]/     # authenticated file proxy
│   │   │   └── ...                # holds, uploads, ics, pdf, exports
│   │   ├── checkout-simulator/[invoiceId]/
│   │   ├── sitemap.ts, robots.ts, manifest.ts
│   ├── components/                # ui/ (shadcn), marketing/, booking/, compare/, portal/, agency/, admin/, motion/
│   ├── i18n/                      # routing.ts, navigation.ts, request.ts
│   ├── lib/                       # money.ts (IDR/USD formatting + integer math), fx.ts, dates.ts (WIB/AST/Hijri), crypto.ts, utils
│   ├── server/
│   │   ├── redis.ts               # Upstash client + in-memory fallback
│   │   ├── lua/                   # seat hold / convert / release scripts
│   │   ├── repositories/
│   │   ├── services/              # packages, departures, seats, booking, installments, payments, documents, visa, manifest, notifications, backup
│   │   ├── auth/                  # sessions, passwords, tokens, permissions (can())
│   │   ├── xendit/                # client, simulator, webhook verification
│   │   ├── email/                 # React Email templates (bilingual)
│   │   └── pdf/                   # receipt, invoice, e-ID card, itinerary, manifest
│   └── middleware.ts
├── tests/unit/  tests/e2e/
├── .env.example
├── vercel.json                    # NO crons block
└── README.md
```

---

## 14. Environment Variables (`.env.example`)

```bash
# App
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_WHATSAPP_NUMBER=62812xxxxxxx
ENABLE_DEMO_LOGIN=false

# Upstash Redis (Vercel Marketplace injects KV_* automatically; UPSTASH_* also supported)
KV_REST_API_URL=
KV_REST_API_TOKEN=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Auth & encryption
AUTH_SECRET=                       # openssl rand -hex 32
SESSION_COOKIE_NAME=tl_session
DATA_ENCRYPTION_KEY=               # 32-byte base64 key for AES-256-GCM (NIK, passport no., medical notes)

# Xendit
XENDIT_SECRET_KEY=                 # empty = local simulator
XENDIT_WEBHOOK_TOKEN=
XENDIT_MODE=test                   # test | live

# Email
RESEND_API_KEY=
EMAIL_FROM="TravelLab <noreply@travellab.id>"
ADMIN_NOTIFICATION_EMAIL=

# Storage
BLOB_READ_WRITE_TOKEN=

# Cron (also add APP_URL + CRON_SECRET as GitHub Actions secrets)
CRON_SECRET=

# Seed
SEED_ADMIN_PASSWORD=
SEED_DEMO_PASSWORD=
```

---

## 15. Seed Data & Demo Accounts

Seed (`pnpm seed`, and auto-seed in local in-memory mode):

- **Packages (at least 10):** Umroh Reguler 9 Hari (IDR), Umroh Reguler 12 Hari (IDR), Umroh Plus Turki 12 Hari (IDR), Umroh Plus Dubai 10 Hari (IDR), Umroh Plus Aqsa 12 Hari (USD), Umroh Ramadhan I'tikaf 15 Hari (IDR), Haji Khusus 26 Hari (USD), Haji Furoda 21 Hari (USD), Tour Halal Turki 10 Hari (IDR), Tour Halal Uzbekistan 9 Hari (IDR), Tour Halal Jepang 7 Hari (IDR), Tour Halal Korea 7 Hari (IDR)
- 2 to 4 departures per package over the next 12 months, with varied seats left (including one `almost_full` and one `full` with waitlist)
- Hotels (Makkah, Madinah, Istanbul, Tashkent, Tokyo, Seoul, etc.) with realistic distances, airlines (Saudia, Garuda Indonesia, Turkish Airlines, Emirates, Qatar Airways, Oman Air)
- Exchange rate (e.g., `1 USD = Rp 16.300`, editable)
- Bookings in every status, installments paid / due / overdue, documents in every status, one issued visa
- Testimonials, FAQs (12, bilingual), articles (4), manasik content, promo codes

| Role                                                       | Name               | Email                     | Password             |
| ---------------------------------------------------------- | ------------------ | ------------------------- | -------------------- |
| Jamaah (family booker, 3 jamaah, installments in progress) | Bapak Ahmad Fauzi  | `jamaah@travellab.id`     | `TravelLabDemo123!`  |
| Jamaah (paid in full, visa issued)                         | Ibu Siti Rahmawati | `siti@travellab.id`       | `TravelLabDemo123!`  |
| CS / Sales                                                 | Rina Kartika       | `cs@travellab.id`         | `TravelLabDemo123!`  |
| Document Officer                                           | Dimas Pratama      | `dokumen@travellab.id`    | `TravelLabDemo123!`  |
| Finance                                                    | Yusuf Hidayat      | `finance@travellab.id`    | `TravelLabDemo123!`  |
| Tour Leader / Muthawwif                                    | Ustadz Hasan Basri | `tourleader@travellab.id` | `TravelLabDemo123!`  |
| Admin (Owner)                                              | H. Abdullah Rahman | `admin@travellab.id`      | `TravelLabAdmin123!` |

Seed promo codes: `UMROH2027` (Rp 1.000.000 off Umrah packages), `KELUARGA5` (5% off for 4+ jamaah in one booking), `EARLYBIRD` (Rp 2.000.000 off departures 6+ months away).

---

## 16. Delivery Phases & Acceptance Criteria

### Phase 1: Foundation

Next.js + TS strict + Tailwind v4 + shadcn/ui + brand tokens + fonts; next-intl with localized pathnames and persistent locale; currency toggle with persistence; Redis client + in-memory fallback; repositories + Zod schemas; seed; ESLint / Prettier / Husky; Vitest + Playwright setup.
**Done when:** language & currency persistence tests (§5.4) pass; `pnpm typecheck`, `pnpm lint`, `pnpm test:unit` green.

### Phase 2: Marketing Site & Catalog

Home (all sections + animations), package listings with filters, package detail, departures calendar, about, testimonials, articles, FAQ, contact, legal pages, SEO basics.
**Done when:** all public pages render in ID and EN with prices in IDR and USD; zero horizontal overflow at 375px and 1280px; Lighthouse targets met on home and package detail.

### Phase 3: Comparison

Compare tray, compare page, shareable URLs, mobile swipe layout, differences-only toggle, best-value highlights.
**Done when:** E2E compares 3 packages, toggles language, keeps selection, and opens the booking wizard from a column.

### Phase 4: Auth & Roles

Register / login / verify / reset, sessions, role guards, permission helper, staff accounts, demo login cards.
**Done when:** unit tests for `can()`; E2E proves a jamaah gets `403` on another account's booking and on `/agency` and `/admin`.

### Phase 5: Seat Booking

Booking wizard, atomic Lua seat holds, countdown, waitlist, guest instant account, add-ons, promo, payment plan preview.
**Done when:** concurrency unit test (50 parallel holds on 10 seats → exactly 10 succeed); hold expiry releases seats; E2E completes the wizard.

### Phase 6: Payments (Xendit)

DP / full invoices, installment schedule engine, on-demand installment invoices, webhook with idempotency, local simulator, manual payments and transfer proof, receipts PDF, FX rate locking for USD packages, overdue flags.
**Done when:** unit tests for installment math (integer, remainder on last installment, USD → IDR locking); E2E pays DP and one installment via simulator and sees updated balance and receipt.

### Phase 7: Jamaah Portal

Dashboard, bookings, payments, travelers, document uploads with checklist and statuses, visa tracker, trip page, manasik, kit, profile, UU PDP export / deletion.
**Done when:** E2E uploads a passport, staff rejects it with reason, jamaah re-uploads, staff approves, visa issued and downloaded.

### Phase 8: Agency & Admin Portals

Ops dashboard, departures, bookings (manual booking, transfer, cancel with policy), jamaah CRM, document queue, visa pipeline, payments ledger, manifest & rooming builder with Excel export, manasik QR attendance, kit, tour leader view, leads; Admin KPIs, package / departure CRUD, exchange rate, promos, staff, CMS, settings, audit log, backups.
**Done when:** every role sees only its allowed menu and routes; all exports download; audit log records money and document changes.

### Phase 9: Crons, Polish & Launch

GitHub Actions cron workflow + cron routes, emails (bilingual React Email), PWA, security headers, JSON-LD, OG images, sitemap, reduced-motion support, error boundaries, README.
**Done when:** each cron route returns `401` without the secret and `{ ok: true }` with it; README covers local setup, Vercel + Upstash connection, Xendit test mode, GitHub Actions secrets, and demo accounts.

---

## 17. Coding Standards

- Strict TypeScript, no `any`, no non-null assertions without a comment
- Server Components by default; `"use client"` only where interaction or motion is needed
- All money as integers via `src/lib/money.ts` helpers; never format currency inline
- All dates via `src/lib/dates.ts` (UTC storage, WIB / AST display, Hijri helper)
- All user-facing strings in message files (no hardcoded copy in components); content entities bilingual
- Locale-aware navigation only (`@/i18n/navigation`)
- Small, focused components; feature folders; services contain business logic, not pages
- Every Server Action / Route Handler: auth check → permission check → Zod validation → service call → audit (if applicable)
- Conventional commits; PR-sized changes per phase
- No em dashes in UI copy; no raw Unicode flag emojis

---

## 18. Final Deliverables

1. Complete Next.js codebase following this spec, deployable to **Vercel Hobby**
2. `README.md`: features, local setup (zero-config mode), demo accounts, seeding Upstash, environment variables, Vercel + Upstash (Marketplace) connection, Xendit test mode and webhook setup, GitHub Actions cron setup (`APP_URL`, `CRON_SECRET`), deployment checklist
3. `.env.example`
4. `.github/workflows/cron-jobs.yml`
5. Seed script with realistic Indonesian demo data
6. Passing `pnpm typecheck`, `pnpm lint`, `pnpm test:unit`, `pnpm build`, `pnpm test:e2e`
