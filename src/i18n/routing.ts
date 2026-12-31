import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["id", "en"] as const,
  defaultLocale: "id",
  localePrefix: "always",
  localeCookie: {
    name: "NEXT_LOCALE",
    maxAge: 60 * 60 * 24 * 365, // 1 year
    sameSite: "lax",
    path: "/",
  },
  pathnames: {
    "/": "/",
    "/packages": {
      id: "/paket",
      en: "/packages",
    },
    "/packages/umrah": {
      id: "/paket/umroh",
      en: "/packages/umrah",
    },
    "/packages/hajj": {
      id: "/paket/haji",
      en: "/packages/hajj",
    },
    "/packages/halal-tour": {
      id: "/paket/tour-halal",
      en: "/packages/halal-tour",
    },
    "/packages/[slug]": {
      id: "/paket/[slug]",
      en: "/packages/[slug]",
    },
    "/compare": {
      id: "/bandingkan",
      en: "/compare",
    },
    "/departures": {
      id: "/jadwal-keberangkatan",
      en: "/departures",
    },
    "/book/[departureId]": {
      id: "/pesan/[departureId]",
      en: "/book/[departureId]",
    },
    "/checkout/[bookingId]": {
      id: "/checkout/[bookingId]",
      en: "/checkout/[bookingId]",
    },
    "/umrah-savings": {
      id: "/tabungan-umroh",
      en: "/umrah-savings",
    },
    "/manasik": "/manasik",
    "/about": {
      id: "/tentang",
      en: "/about",
    },
    "/testimonials": {
      id: "/testimoni",
      en: "/testimonials",
    },
    "/gallery": {
      id: "/galeri",
      en: "/gallery",
    },
    "/articles": {
      id: "/artikel",
      en: "/articles",
    },
    "/articles/[slug]": {
      id: "/artikel/[slug]",
      en: "/articles/[slug]",
    },
    "/faq": "/faq",
    "/contact": {
      id: "/kontak",
      en: "/contact",
    },
    "/check-booking": {
      id: "/cek-booking",
      en: "/check-booking",
    },
    "/privacy": {
      id: "/kebijakan-privasi",
      en: "/privacy",
    },
    "/terms": {
      id: "/syarat-ketentuan",
      en: "/terms",
    },
    "/cancellation-policy": {
      id: "/kebijakan-pembatalan",
      en: "/cancellation-policy",
    },
    "/login": {
      id: "/masuk",
      en: "/login",
    },
    "/register": {
      id: "/daftar",
      en: "/register",
    },
    "/forgot-password": {
      id: "/lupa-password",
      en: "/forgot-password",
    },
    "/reset-password": {
      id: "/reset-password",
      en: "/reset-password",
    },
    "/verify-email": {
      id: "/verifikasi-email",
      en: "/verify-email",
    },
    // Jamaah Portal
    "/portal": "/portal",
    "/portal/bookings": {
      id: "/portal/pesanan",
      en: "/portal/bookings",
    },
    "/portal/bookings/[bookingId]": {
      id: "/portal/pesanan/[bookingId]",
      en: "/portal/bookings/[bookingId]",
    },
    "/portal/payments": {
      id: "/portal/pembayaran",
      en: "/portal/payments",
    },
    "/portal/travelers": {
      id: "/portal/jamaah",
      en: "/portal/travelers",
    },
    "/portal/documents": {
      id: "/portal/dokumen",
      en: "/portal/documents",
    },
    "/portal/visa": "/portal/visa",
    "/portal/trip": {
      id: "/portal/keberangkatan",
      en: "/portal/trip",
    },
    "/portal/manasik": "/portal/manasik",
    "/portal/kit": {
      id: "/portal/perlengkapan",
      en: "/portal/kit",
    },
    "/portal/savings": {
      id: "/portal/tabungan",
      en: "/portal/savings",
    },
    "/portal/profile": {
      id: "/portal/profil",
      en: "/portal/profile",
    },
    // Agency Portal
    "/agency": "/agency",
    "/agency/departures": {
      id: "/agency/keberangkatan",
      en: "/agency/departures",
    },
    "/agency/bookings": {
      id: "/agency/pesanan",
      en: "/agency/bookings",
    },
    "/agency/travelers": {
      id: "/agency/jamaah",
      en: "/agency/travelers",
    },
    "/agency/documents": {
      id: "/agency/dokumen",
      en: "/agency/documents",
    },
    "/agency/visa": "/agency/visa",
    "/agency/payments": {
      id: "/agency/pembayaran",
      en: "/agency/payments",
    },
    "/agency/manifest": "/agency/manifest",
    "/agency/manasik": "/agency/manasik",
    "/agency/kit": {
      id: "/agency/perlengkapan",
      en: "/agency/kit",
    },
    "/agency/tour-leader": "/agency/tour-leader",
    "/agency/leads": "/agency/leads",
    // Admin Portal
    "/admin": "/admin",
    "/admin/packages": {
      id: "/admin/paket",
      en: "/admin/packages",
    },
    "/admin/departures": {
      id: "/admin/keberangkatan",
      en: "/admin/departures",
    },
    "/admin/exchange-rate": {
      id: "/admin/kurs",
      en: "/admin/exchange-rate",
    },
    "/admin/promos": {
      id: "/admin/promo",
      en: "/admin/promos",
    },
    "/admin/staff": "/admin/staff",
    "/admin/cms": "/admin/cms",
    "/admin/settings": {
      id: "/admin/pengaturan",
      en: "/admin/settings",
    },
    "/admin/audit": "/admin/audit",
    "/admin/backup": "/admin/backup",
  },
});

export type Locale = (typeof routing.locales)[number];
export type AppPathname = keyof typeof routing.pathnames;
