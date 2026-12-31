import React from "react";
import Image from "next/image";
import { setRequestLocale } from "next-intl/server";

const GALLERY_ITEMS = [
  {
    src: "/images/hero-makkah.svg",
    title: { id: "Masjidil Haram, Makkah", en: "Masjidil Haram, Makkah" },
  },
  {
    src: "/images/hero-madinah.svg",
    title: { id: "Masjid Nabawi, Madinah", en: "Masjid Nabawi, Madinah" },
  },
  {
    src: "/images/hero-turkey.svg",
    title: { id: "Istanbul & Bosphorus, Turki", en: "Istanbul & Bosphorus, Turkey" },
  },
  {
    src: "/images/hero-uzbekistan.svg",
    title: { id: "Samarkand, Uzbekistan", en: "Samarkand, Uzbekistan" },
  },
  {
    src: "/images/hero-japan.svg",
    title: { id: "Gunung Fuji & Tokyo, Jepang", en: "Mount Fuji & Tokyo, Japan" },
  },
];

export default async function GalleryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A] sm:text-4xl">
            {locale === "en" ? "Journey Gallery" : "Galeri Perjalanan Jamaah"}
          </h1>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {GALLERY_ITEMS.map((item, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-[#DDE3EF] bg-white shadow-xs"
            >
              <div className="relative h-56 bg-[#1D2D4A]">
                <Image
                  src={item.src}
                  alt={locale === "en" ? item.title.en : item.title.id}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="p-4 font-serif font-bold text-[#1D2D4A]">
                {locale === "en" ? item.title.en : item.title.id}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
