# TravelLab: Umrah, Hajj & Halal Tour Agency Platform

A full-stack, bilingual (**Indonesian-first** `/id/*`, **English** `/en/*`), dual-currency (**IDR / USD**) website and operations platform for an Indonesian Umrah, Hajj, and Halal Tour agency.

Built with **Next.js 15 (App Router)**, **React 19**, **TypeScript (strict mode)**, **Tailwind CSS v4**, **Motion**, **next-intl**, **Upstash Redis** (sole data store with zero-config in-memory fallback), **Xendit** (Invoices API v2 + Webhooks + local simulator), **Resend**, **Vercel Blob**, **`@react-pdf/renderer`**, and **ExcelJS**.

---

## Key Features

- **Customer Journey End-to-End:** Package Comparison -> Atomic Seat Booking & 15-Minute Hold -> DP & Monthly Installment Payments (Xendit) -> Jamaah Portal (Passport / Visa Uploads, E-Visa Download, E-ID Card PDF).
- **3 Separate Role-Gated Portals:**
  - **Jamaah Portal (`/portal/*`):** Dashboard with Gregorian + Hijri countdown, bookings, installment timeline, early/partial payments, family traveler profiles, document checklist & uploader, visa tracker, trip itinerary + prayer/Qibla widget + E-ID card PDF, manasik, kit status, Umrah savings ledger, and UU PDP JSON export / deletion request.
  - **Agency Portal (`/agency/*`):** Role-scoped operations for `cs`, `documents`, `finance`, `tour_leader`, and `admin` covering departures & waitlists, booking transfer/cancel with policy calculation, Jamaah CRM, document verification queue with bulk ZIP export, visa pipeline + e-visa issuance, payments ledger + Excel export, flight manifest & rooming builder + Excel export, manasik QR check-in, kit distribution, tour leader group announcements, and leads pipeline.
  - **Admin Portal (`/admin/*`):** Business KPIs & conversion funnel, package pricing management, departure CRUD, USD/IDR exchange rate management & history, promos & referral codes, staff account creation, bilingual CMS overview, business settings + demo data reset, full audit log, and sanitized data backups.
- **Persistent Language (ID/EN) & Currency (IDR/USD):** Localized pathnames (`/id/paket/...` <-> `/en/packages/...`), `NEXT_LOCALE` and `TL_CURRENCY` cookies, locale preserved across reloads, new tabs, login/logout, and Xendit checkout return.
- **Security & Compliance (UU PDP Law No. 27/2022):** AES-256-GCM application-level encryption for NIK, passport numbers, and medical notes; private document proxy `/api/files/[docId]` with role/ownership checks and staff view audit logging; constant-time webhook & cron token verification; strict CSP & security headers.
- **Vercel Hobby Friendly Crons:** Scheduled jobs run via `.github/workflows/cron-jobs.yml` (no `crons` block in `vercel.json`).

---

## Quick Start (Local Zero-Config Mode)

TravelLab runs locally with **zero configuration** when `.env.local` is empty:

- **Database:** Auto-seeded in-memory Redis fallback (12 packages, 36 departures, 7 demo accounts, promos, FAQs, articles, manasik).
- **Payments:** Local Xendit Simulator at `/checkout-simulator/[invoiceId]` invoking the real idempotent webhook processor.
- **Email:** All transactional emails (verification, password reset, receipts, document updates) are logged to the server console.
- **File Uploads:** Stored locally in memory and served through the authenticated `/api/files/[docId]` proxy.

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Demo Accounts (Local / `ENABLE_DEMO_LOGIN=true`)

| Role                               | Name               | Email                     | Password             |
| ---------------------------------- | ------------------ | ------------------------- | -------------------- |
| Jamaah (family, installments)      | Bapak Ahmad Fauzi  | `jamaah@travellab.id`     | `TravelLabDemo123!`  |
| Jamaah (paid in full, visa issued) | Ibu Siti Rahmawati | `siti@travellab.id`       | `TravelLabDemo123!`  |
| CS / Sales                         | Rina Kartika       | `cs@travellab.id`         | `TravelLabDemo123!`  |
| Document Officer                   | Dimas Pratama      | `dokumen@travellab.id`    | `TravelLabDemo123!`  |
| Finance                            | Yusuf Hidayat      | `finance@travellab.id`    | `TravelLabDemo123!`  |
| Tour Leader / Muthawwif            | Ustadz Hasan Basri | `tourleader@travellab.id` | `TravelLabDemo123!`  |
| Admin (Owner 1)                    | H. Abdullah Rahman | `admin@travellab.id`      | `TravelLabAdmin123!` |
| Admin (Co-Owner 2)                 | Hj. Fatimah Zahra  | `admin2@travellab.id`     | `TravelLabAdmin123!` |

**Seed Promo Codes:**

- `UMROH2027` (Rp 1.000.000 off Umrah packages)
- `KELUARGA5` (5% off for 4+ pilgrims in one booking)
- `EARLYBIRD` (Rp 2.000.000 off departures 6+ months away)

---

## Scripts & Verification

```bash
pnpm typecheck     # Strict TypeScript check
pnpm lint          # ESLint (flat config + locale-aware navigation enforcement)
pnpm test:unit     # Vitest unit tests (money, dates, crypto, RBAC, auth, concurrency, payments, crons)
pnpm build         # Production Next.js build
pnpm test:e2e      # Playwright E2E tests
pnpm seed          # Seed Upstash Redis (or verify seed in local mode)
```

---

## Deploying to Vercel & Connecting Services

### 1. Deploy to Vercel (Hobby Plan)

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new) and keep the default Next.js build settings.
3. Add environment variables from `.env.example`:
   - `NEXT_PUBLIC_SITE_URL=https://your-domain.vercel.app`
   - `AUTH_SECRET` (`openssl rand -hex 32`)
   - `DATA_ENCRYPTION_KEY` (`openssl rand -base64 32`)
   - `CRON_SECRET` (`openssl rand -hex 32`)
   - `ENABLE_DEMO_LOGIN=false` (set `true` only if you want 1-click demo login cards on a staging deployment)

### 2. Connect Upstash Redis (via Vercel Marketplace)

1. In your Vercel project dashboard, open **Storage -> Create Database -> Upstash for Redis** (via Vercel Marketplace).
2. Connect the store to your project; Vercel automatically injects `KV_REST_API_URL` and `KV_REST_API_TOKEN` (TravelLab also supports `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`).
3. Pull env vars locally (`vercel env pull .env.local`) and seed initial data:
   ```bash
   pnpm seed
   ```
   _(On first request to an empty Redis instance, TravelLab will also auto-seed if `tl:packages:all` is empty.)_

### 3. Connect Vercel Blob & Resend (Optional for Production)

- **Vercel Blob:** Create a Blob store in Vercel Storage -> injects `BLOB_READ_WRITE_TOKEN` for private document storage and daily Redis backups.
- **Resend:** Create an API key at [resend.com](https://resend.com), verify your sender domain, and set `RESEND_API_KEY` and `EMAIL_FROM`.

### 4. Connect Xendit (Test Mode -> Live Mode)

1. Log in to the [Xendit Dashboard](https://dashboard.xendit.co/) (start in **Test Mode**).
2. Create a Secret API Key with **Money-In (Invoices: Write & Read)** permissions and set `XENDIT_SECRET_KEY` in Vercel.
3. Go to **Settings -> Webhooks -> Invoices paid** and set the callback URL to:
   ```
   https://your-domain.vercel.app/api/webhooks/xendit
   ```
4. Copy the **Webhook Verification Token** from Xendit and set it as `XENDIT_WEBHOOK_TOKEN` in Vercel.
5. Switch `XENDIT_MODE=live` and replace keys with Live keys when ready for production.

### 5. Set Up Scheduled Cron Jobs (GitHub Actions)

Because Vercel Hobby limits cron frequency and count, `vercel.json` intentionally has **no `crons` block**. Instead, `.github/workflows/cron-jobs.yml` invokes all 5 protected endpoints:

- `/api/cron/maintenance` (every 15 minutes)
- `/api/cron/payment-reminders` (01:00 UTC / 08:00 WIB)
- `/api/cron/document-reminders` (02:00 UTC / 09:00 WIB)
- `/api/cron/trip-reminders` (03:00 UTC / 10:00 WIB)
- `/api/cron/backup` (20:00 UTC / 03:00 WIB)

**Setup Steps:**

1. Ensure `CRON_SECRET` is set in your Vercel project Environment Variables.
2. In your GitHub repository, go to **Settings -> Secrets and variables -> Actions** and add:
   - `APP_URL` = `https://your-domain.vercel.app`
   - `CRON_SECRET` = _(exact same value as in Vercel)_
3. Test immediately via **Actions -> TravelLab Scheduled Cron Jobs -> Run workflow** (choose `all` or a single job).
4. **Alternative (cron-job.org):** You can also point [cron-job.org](https://cron-job.org) at each `GET https://your-domain.vercel.app/api/cron/<job>` URL with custom header `Authorization: Bearer <CRON_SECRET>`.

---

## Architecture & Implementation Notes

- **Canonical Routes with Localized Pathnames:** App Router folders use canonical English keys inside `src/app/[locale]/...` mapped via `next-intl` `routing.pathnames` to Indonesian (`/id/paket`, `/id/bandingkan`, `/id/pesan/[departureId]`, `/id/portal/dokumen`, etc.) and English (`/en/packages`, `/en/compare`, `/en/book/[departureId]`, `/en/portal/documents`, etc.). A pure `buildLocalizedUrl` helper preserves dynamic segments and query strings across language switches.
- **In-Memory Concurrency Atomicity:** `InMemoryRedis` implements synchronous critical sections (`holdSeatsSync`, `sellDirectSeatsSync`) mirroring the single-threaded atomicity of the Redis Lua scripts (`HOLD_SEATS_LUA`, `CONVERT_HOLD_TO_SOLD_LUA`, `RELEASE_HOLD_LUA`) so local development and unit tests enforce zero overbooking under parallel load.
- **Private Document Serving:** Even when using Vercel Blob, documents are uploaded under unguessable random paths and never linked directly in HTML; every preview and download flows through `/api/files/[docId]` with session + RBAC/ownership checks and audit logging.
