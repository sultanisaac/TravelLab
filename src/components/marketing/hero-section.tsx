"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { Search, ShieldCheck, Users, Award, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

const HERO_SLIDES = [
  { src: "/images/hero-makkah.svg", alt: "Masjidil Haram Makkah" },
  { src: "/images/hero-madinah.svg", alt: "Masjid Nabawi Madinah" },
  { src: "/images/hero-turkey.svg", alt: "Istanbul Heritage" },
];

export function HeroSection({
  ppiuNumber,
  pihkNumber,
}: {
  ppiuNumber: string;
  pihkNumber: string;
}) {
  const t = useTranslations("home");
  const tNav = useTranslations("nav");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();

  const [slideIndex, setSlideIndex] = useState(0);
  const [category, setCategory] = useState("");
  const [month, setMonth] = useState("");
  const [city, setCity] = useState("");
  const [budget, setBudget] = useState("");

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 7000);
    return () => clearInterval(timer);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query: Record<string, string> = {};
    if (category) query.category = category;
    if (month) query.month = month;
    if (city) query.city = city;
    if (budget) query.budget = budget;
    router.push({ pathname: "/packages", query });
  };

  return (
    <section className="relative overflow-hidden bg-[#121E32] text-white">
      {/* Cross-fading Ken Burns Background */}
      <div className="absolute inset-0">
        <AnimatePresence mode="sync">
          <motion.div
            key={slideIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1 }}
            className="absolute inset-0"
          >
            <Image
              src={HERO_SLIDES[slideIndex]!.src}
              alt={HERO_SLIDES[slideIndex]!.alt}
              fill
              priority
              className="animate-ken-burns object-cover"
            />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-[#121E32]/80 via-[#1D2D4A]/70 to-[#121E32]/92" />
        <div className="islamic-pattern absolute inset-0 opacity-60" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <p className="font-arabic mb-3 text-2xl text-[#E8B44A] sm:text-3xl" dir="rtl">
            {t("arabicGreeting")}
          </p>

          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#E8B44A]/40 bg-white/10 px-4 py-1.5 text-xs font-semibold text-[#FDF8EF] backdrop-blur-xs">
            <ShieldCheck className="h-4 w-4 text-[#E8B44A]" />
            <span>{t("heroBadge", { ppiu: ppiuNumber, pihk: pihkNumber })}</span>
          </div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="font-serif text-3xl leading-tight font-bold tracking-tight text-white sm:text-5xl lg:text-[54px]"
          >
            {t("heroTitle")}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg"
          >
            {t("heroSubtitle")}
          </motion.p>
        </div>

        {/* Search Widget */}
        <motion.form
          onSubmit={handleSearch}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.2 }}
          className="mx-auto mt-10 max-w-5xl rounded-2xl border border-white/15 bg-white/95 p-4 text-[#1A1A2E] shadow-2xl backdrop-blur-md sm:p-5"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#64748B]">
                {t("searchCategory")}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] px-3 text-sm font-medium text-[#1D2D4A]"
              >
                <option value="">{tCommon("all")}</option>
                <option value="umrah">{tNav("umrah")}</option>
                <option value="hajj">{tNav("hajj")}</option>
                <option value="halal-tour">{tNav("halalTour")}</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#64748B]">
                {t("searchMonth")}
              </label>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] px-3 text-sm font-medium text-[#1D2D4A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#64748B]">
                {t("searchCity")}
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] px-3 text-sm font-medium text-[#1D2D4A]"
              >
                <option value="">{tCommon("all")}</option>
                <option value="CGK">Jakarta (CGK)</option>
                <option value="SUB">Surabaya (SUB)</option>
                <option value="KNO">Medan (KNO)</option>
                <option value="UPG">Makassar (UPG)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#64748B]">
                {t("searchBudget")}
              </label>
              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] px-3 text-sm font-medium text-[#1D2D4A]"
              >
                <option value="">{tCommon("all")}</option>
                <option value="30000000">
                  {locale === "en" ? "Up to Rp 30M" : "Hingga Rp 30 Juta"}
                </option>
                <option value="40000000">
                  {locale === "en" ? "Up to Rp 40M" : "Hingga Rp 40 Juta"}
                </option>
                <option value="60000000">
                  {locale === "en" ? "Up to Rp 60M" : "Hingga Rp 60 Juta"}
                </option>
                <option value="300000000">
                  {locale === "en" ? "Up to Rp 300M (Hajj)" : "Hingga Rp 300 Juta (Haji)"}
                </option>
              </select>
            </div>

            <div className="flex items-end">
              <Button type="submit" variant="gold" className="w-full">
                <Search className="h-4 w-4" />
                <span>{t("searchSubmit")}</span>
              </Button>
            </div>
          </div>
        </motion.form>

        {/* Trust Bar */}
        <div className="mx-auto mt-10 grid max-w-3xl grid-cols-1 gap-4 text-center sm:grid-cols-3">
          <div className="flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 backdrop-blur-xs">
            <Users className="h-5 w-5 text-[#E8B44A]" />
            <span className="text-sm font-semibold">{t("trustJamaah")}</span>
          </div>
          <div className="flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 backdrop-blur-xs">
            <Award className="h-5 w-5 text-[#E8B44A]" />
            <span className="text-sm font-semibold">{t("trustYears")}</span>
          </div>
          <div className="flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 backdrop-blur-xs">
            <Star className="h-5 w-5 fill-[#E8B44A] text-[#E8B44A]" />
            <span className="text-sm font-semibold">{t("trustRating")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
