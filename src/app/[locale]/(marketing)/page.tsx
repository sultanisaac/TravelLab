import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  Hotel,
  MapPin,
  Plane,
  ShieldCheck,
  Star,
  Video,
  BookOpen,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { opsRepo } from "@/server/repositories/ops.repo";
import { listEnrichedPackages, listUpcomingDepartures } from "@/server/services/catalog.service";
import { HeroSection } from "@/components/marketing/hero-section";
import { PackageCard } from "@/components/marketing/package-card";
import { SeatsLeftBar } from "@/components/marketing/seats-left-bar";
import { InstallmentCalculator } from "@/components/marketing/installment-calculator";
import { FaqAccordion } from "@/components/marketing/faq-accordion";
import { MotionSection } from "@/components/motion/motion-section";
import { PriceDisplay } from "@/components/shared/price-display";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatHijriDate, formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return {
    title: t("siteTitle"),
    description: t("siteDescription"),
    alternates: {
      canonical: `${siteUrl}/${locale}`,
      languages: {
        "id-ID": `${siteUrl}/id`,
        en: `${siteUrl}/en`,
      },
    },
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await ensureSeeded();

  const [t, tCommon, tNav, settings, packages, departures, reviews, articles, faqs] =
    await Promise.all([
      getTranslations("home"),
      getTranslations("common"),
      getTranslations("nav"),
      opsRepo.getSettings(),
      listEnrichedPackages(),
      listUpcomingDepartures(),
      opsRepo.listReviews({ approvedOnly: true }),
      opsRepo.getArticles(),
      opsRepo.getFaqs(),
    ]);

  const featuredPackages = packages.filter((p) => p.featured).slice(0, 6);
  const upcomingTop = departures.slice(0, 6);
  const topFaqs = faqs.slice(0, 8);

  const showcaseHotels = [
    {
      name: "Swissotel Al Maqam Makkah",
      city: "Makkah",
      stars: 5,
      meters: 80,
      landmark: "Masjidil Haram",
      img: "/images/hero-makkah.svg",
    },
    {
      name: "Anwar Al Madinah Movenpick",
      city: "Madinah",
      stars: 5,
      meters: 50,
      landmark: "Masjid Nabawi",
      img: "/images/hero-madinah.svg",
    },
    {
      name: "Fairmont Makkah Clock Royal Tower",
      city: "Makkah",
      stars: 5,
      meters: 50,
      landmark: "Masjidil Haram",
      img: "/images/hero-makkah.svg",
    },
    {
      name: "The Oberoi Madinah",
      city: "Madinah",
      stars: 5,
      meters: 20,
      landmark: "Masjid Nabawi",
      img: "/images/hero-madinah.svg",
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: settings.brandName,
    legalName: settings.legalName,
    telephone: settings.phone,
    email: settings.email,
    address: getLocalizedText(settings.officeAddress, locale),
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: topFaqs.map((f) => ({
      "@type": "Question",
      name: getLocalizedText(f.question, locale),
      acceptedAnswer: {
        "@type": "Answer",
        text: getLocalizedText(f.answer, locale),
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Section 2: Hero with Search & Trust Line */}
      <HeroSection ppiuNumber={settings.ppiuNumber} pihkNumber={settings.pihkNumber} />

      {/* Section 3: Category Tiles */}
      <section className="bg-[#F7F8FC] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MotionSection>
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="font-serif text-3xl font-bold text-[#1D2D4A]">
                {t("categoriesTitle")}
              </h2>
              <p className="mt-2 text-[#64748B]">{t("categoriesSubtitle")}</p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  href: "/packages/umrah" as const,
                  title: tNav("umrah"),
                  img: "/images/hero-makkah.svg",
                  count: packages.filter((p) => p.category === "umrah").length,
                  desc:
                    locale === "en"
                      ? "Regular 9-12 days, Umrah Plus Turkey, Dubai, Al-Aqsa & Ramadan I'tikaf."
                      : "Umroh Reguler 9-12 hari, Umroh Plus Turki, Dubai, Aqsa & Ramadhan I'tikaf.",
                },
                {
                  href: "/packages/hajj" as const,
                  title: tNav("hajj"),
                  img: "/images/hero-madinah.svg",
                  count: packages.filter((p) => p.category === "hajj").length,
                  desc:
                    locale === "en"
                      ? "Official PIHK Special Hajj & Immediate-departure Hajj Furoda VIP."
                      : "Haji Khusus resmi PIHK Kemenag & Haji Furoda Visa Mujamalah VIP.",
                },
                {
                  href: "/packages/halal-tour" as const,
                  title: tNav("halalTour"),
                  img: "/images/hero-turkey.svg",
                  count: packages.filter((p) => p.category === "halal-tour").length,
                  desc:
                    locale === "en"
                      ? "Turkey, Uzbekistan, Japan & South Korea with 100% halal dining."
                      : "Turki, Uzbekistan, Jepang & Korea dengan kuliner halal & jadwal shalat.",
                },
              ].map((cat) => (
                <Link
                  key={cat.href}
                  href={cat.href}
                  className="group relative flex h-64 flex-col justify-end overflow-hidden rounded-2xl border border-[#DDE3EF] bg-[#1D2D4A] p-6 text-white shadow-[0_4px_24px_rgba(29,45,74,0.1)]"
                >
                  <Image
                    src={cat.img}
                    alt={cat.title}
                    fill
                    className="object-cover opacity-75 transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121E32] via-[#121E32]/50 to-transparent" />
                  <div className="relative z-10">
                    <Badge variant="gold" className="mb-2">
                      {cat.count} {locale === "en" ? "Packages" : "Paket"}
                    </Badge>
                    <h3 className="font-serif text-2xl font-bold">{cat.title}</h3>
                    <p className="mt-1 text-sm text-slate-200">{cat.desc}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#E8B44A]">
                      {tCommon("viewDetails")} <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </MotionSection>
        </div>
      </section>

      {/* Section 4: Upcoming Departures */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MotionSection>
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-serif text-3xl font-bold text-[#1D2D4A]">
                  {t("upcomingTitle")}
                </h2>
                <p className="mt-2 text-[#64748B]">{t("upcomingSubtitle")}</p>
              </div>
              <Button asChild variant="outline">
                <Link href="/departures">
                  {tNav("departures")} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {upcomingTop.map((dep) => (
                <div
                  key={dep.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DDE3EF] bg-[#F7F8FC] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1D2D4A]">
                        <Calendar className="h-3.5 w-3.5 text-[#C8952A]" />
                        {formatWibDate(dep.departureDate, locale)}
                      </span>
                      <span>{dep.flightNumberOutbound}</span>
                    </div>
                    <div className="mt-1 text-[11px] font-medium text-[#C8952A]">
                      {formatHijriDate(dep.departureDate, locale)}
                    </div>
                    <h3 className="mt-2 font-serif text-lg font-bold text-[#1D2D4A]">
                      {dep.package ? getLocalizedText(dep.package.title, locale) : dep.packageId}
                    </h3>
                  </div>

                  <SeatsLeftBar
                    quota={dep.seats.quota}
                    available={dep.seats.available}
                    status={dep.status}
                  />

                  <div className="flex items-center justify-between border-t border-[#DDE3EF] pt-2">
                    {dep.package && (
                      <PriceDisplay
                        amount={dep.priceOverride?.quad ?? dep.package.pricing.quad}
                        baseCurrency={dep.package.baseCurrency}
                        className="text-lg text-[#1D2D4A]"
                      />
                    )}
                    <Button
                      asChild
                      variant={dep.seats.available > 0 ? "gold" : "outline"}
                      size="sm"
                    >
                      <Link
                        href={{ pathname: "/book/[departureId]", params: { departureId: dep.id } }}
                      >
                        {dep.seats.available > 0 ? tCommon("bookNow") : tCommon("waitlist")}
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </MotionSection>
        </div>
      </section>

      {/* Section 5: Featured Packages */}
      <section className="bg-[#F7F8FC] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MotionSection>
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-serif text-3xl font-bold text-[#1D2D4A]">
                  {t("featuredTitle")}
                </h2>
                <p className="mt-2 text-[#64748B]">{t("featuredSubtitle")}</p>
              </div>
              <Button asChild variant="default">
                <Link href="/packages">
                  {tNav("packages")} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredPackages.map((pkg) => (
                <PackageCard key={pkg.id} pkg={pkg} />
              ))}
            </div>
          </MotionSection>
        </div>
      </section>

      {/* Section 6: Why Us & Kemenag 5 Pasti */}
      <section className="relative overflow-hidden bg-[#1D2D4A] py-16 text-white">
        <div className="islamic-pattern absolute inset-0 opacity-40" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MotionSection>
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div>
                <Badge variant="gold" className="mb-4">
                  PPIU {settings.ppiuNumber} · PIHK {settings.pihkNumber}
                </Badge>
                <h2 className="font-serif text-3xl font-bold">{t("whyTitle")}</h2>
                <p className="mt-3 leading-relaxed text-slate-300">{t("whySubtitle")}</p>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      icon: ShieldCheck,
                      title: locale === "en" ? "Licensed & Audited" : "Berizin Resmi Kemenag",
                      desc:
                        locale === "en" ? "Verified on SISKOPATUH" : "Terverifikasi di SISKOPATUH",
                    },
                    {
                      icon: Plane,
                      title: locale === "en" ? "Direct Airlines" : "Penerbangan Langsung",
                      desc: "Saudia, Garuda Indonesia, Turkish",
                    },
                    {
                      icon: Hotel,
                      title: locale === "en" ? "Hotels Steps to Haram" : "Hotel Pelataran Masjid",
                      desc:
                        locale === "en"
                          ? "Transparent walking meters"
                          : "Jarak transparan dalam meter",
                    },
                    {
                      icon: Compass,
                      title: locale === "en" ? "Dedicated Muthawwif" : "Muthawwif Berpengalaman",
                      desc:
                        locale === "en" ? "Guided rituals & manasik" : "Bimbingan ibadah & manasik",
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs"
                    >
                      <item.icon className="mb-2 h-5 w-5 text-[#E8B44A]" />
                      <div className="text-sm font-semibold">{item.title}</div>
                      <div className="mt-0.5 text-xs text-slate-300">{item.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 5 Pasti Umroh Card */}
              <div className="rounded-3xl border border-[#E8B44A]/40 bg-[#121E32]/90 p-7">
                <h3 className="mb-5 font-serif text-2xl font-bold text-[#E8B44A]">
                  {t("fivePastiTitle")}
                </h3>
                <ul className="space-y-3.5 text-sm">
                  {[
                    t("fivePasti1"),
                    t("fivePasti2"),
                    t("fivePasti3"),
                    t("fivePasti4"),
                    t("fivePasti5"),
                  ].map((line, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#E8B44A]" />
                      <span className="text-slate-100">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </MotionSection>
        </div>
      </section>

      {/* Section 7: How It Works */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MotionSection>
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <h2 className="font-serif text-3xl font-bold text-[#1D2D4A]">{t("howTitle")}</h2>
              <p className="mt-2 text-[#64748B]">{t("howSubtitle")}</p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { num: "01", title: t("step1Title"), desc: t("step1Desc") },
                { num: "02", title: t("step2Title"), desc: t("step2Desc") },
                { num: "03", title: t("step3Title"), desc: t("step3Desc") },
                { num: "04", title: t("step4Title"), desc: t("step4Desc") },
                { num: "05", title: t("step5Title"), desc: t("step5Desc") },
              ].map((step) => (
                <div
                  key={step.num}
                  className="relative rounded-2xl border border-[#DDE3EF] bg-[#F7F8FC] p-5"
                >
                  <div className="mb-3 font-serif text-3xl font-bold text-[#C8952A]">
                    {step.num}
                  </div>
                  <h3 className="font-serif text-base font-bold text-[#1D2D4A]">{step.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">{step.desc}</p>
                </div>
              ))}
            </div>
          </MotionSection>
        </div>
      </section>

      {/* Section 8: Installment Calculator */}
      <section className="bg-[#FDF8EF] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MotionSection>
            <InstallmentCalculator packages={packages} />
          </MotionSection>
        </div>
      </section>

      {/* Section 9: Hotels Distance Showcase */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MotionSection>
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="font-serif text-3xl font-bold text-[#1D2D4A]">{t("hotelsTitle")}</h2>
              <p className="mt-2 text-[#64748B]">{t("hotelsSubtitle")}</p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {showcaseHotels.map((h) => (
                <div
                  key={h.name}
                  className="overflow-hidden rounded-2xl border border-[#DDE3EF] bg-white shadow-xs"
                >
                  <div className="relative h-36 bg-[#1D2D4A]">
                    <Image src={h.img} alt={h.name} fill className="object-cover" />
                    <div className="absolute top-3 left-3">
                      <Badge variant="gold">{h.city}</Badge>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="mb-1 flex items-center gap-1 text-[#C8952A]">
                      {Array.from({ length: h.stars }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-[#C8952A]" />
                      ))}
                    </div>
                    <h3 className="font-serif text-base font-bold text-[#1D2D4A]">{h.name}</h3>
                    <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1E8449]">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>
                        {h.meters}m {locale === "en" ? "to" : "ke"} {h.landmark}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </MotionSection>
        </div>
      </section>

      {/* Section 10: Testimonials */}
      <section className="bg-[#F7F8FC] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MotionSection>
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-serif text-3xl font-bold text-[#1D2D4A]">
                  {t("testimonialsTitle")}
                </h2>
                <p className="mt-2 text-sm text-[#64748B]">
                  Google Rating 4.9 / 5.0 · 600+ Verified Reviews
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href="/testimonials">
                  {tNav("testimonials")} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {reviews.slice(0, 4).map((rev) => (
                <div
                  key={rev.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DDE3EF] bg-white p-5"
                >
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex text-[#C8952A]">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="h-4 w-4 fill-[#C8952A]" />
                        ))}
                      </div>
                      {rev.videoUrl && (
                        <Badge variant="goldPale" className="text-[10px]">
                          <Video className="h-3 w-3" /> Video
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-[#1A1A2E]">
                      &ldquo;{getLocalizedText(rev.comment, locale)}&rdquo;
                    </p>
                  </div>
                  <div className="border-t border-[#F0F2F7] pt-3">
                    <div className="text-sm font-semibold text-[#1D2D4A]">{rev.authorName}</div>
                    <div className="text-xs text-[#64748B]">{rev.authorCity}</div>
                  </div>
                </div>
              ))}
            </div>
          </MotionSection>
        </div>
      </section>

      {/* Section 11: Manasik & Articles */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MotionSection>
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-serif text-3xl font-bold text-[#1D2D4A]">
                  {t("articlesTitle")}
                </h2>
              </div>
              <div className="flex gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href="/manasik">
                    <BookOpen className="h-4 w-4" /> {tNav("manasik")}
                  </Link>
                </Button>
                <Button asChild variant="default" size="sm">
                  <Link href="/articles">{tNav("articles")}</Link>
                </Button>
              </div>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {articles.slice(0, 4).map((art) => (
                <Link
                  key={art.id}
                  href={{ pathname: "/articles/[slug]", params: { slug: art.slug } }}
                  className="group overflow-hidden rounded-2xl border border-[#DDE3EF] bg-white transition-shadow hover:shadow-md"
                >
                  <div className="relative h-36 bg-[#1D2D4A]">
                    <Image
                      src={art.coverImage}
                      alt={getLocalizedText(art.title, locale)}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="line-clamp-2 font-serif text-base font-bold text-[#1D2D4A] group-hover:text-[#C8952A]">
                      {getLocalizedText(art.title, locale)}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs text-[#64748B]">
                      {getLocalizedText(art.excerpt, locale)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </MotionSection>
        </div>
      </section>

      {/* Section 12: FAQ Top 8 */}
      <section className="bg-[#F7F8FC] py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <MotionSection>
            <div className="mb-10 text-center">
              <h2 className="font-serif text-3xl font-bold text-[#1D2D4A]">{t("faqTitle")}</h2>
            </div>
            <FaqAccordion items={topFaqs} />
            <div className="mt-8 text-center">
              <Button asChild variant="outline">
                <Link href="/faq">
                  {locale === "en" ? "View All FAQs" : "Lihat Semua FAQ"}{" "}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </MotionSection>
        </div>
      </section>

      {/* Section 13: Final CTA */}
      <section className="bg-[#1D2D4A] py-16 text-white">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-serif text-3xl font-bold">{t("finalCtaTitle")}</h2>
          <p className="mt-3 text-slate-300">{t("finalCtaSubtitle")}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Button asChild variant="gold" size="lg">
              <Link href="/packages">{tNav("packages")}</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20"
            >
              <Link href="/contact">{tNav("contact")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
