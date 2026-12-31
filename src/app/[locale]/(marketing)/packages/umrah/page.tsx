import React from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listEnrichedPackages } from "@/server/services/catalog.service";
import { PackageCatalogView } from "@/components/marketing/package-catalog-view";

export default async function UmrahPackagesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [tNav, packages] = await Promise.all([
    getTranslations("nav"),
    listEnrichedPackages({ category: "umrah" }),
  ]);

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A] sm:text-4xl">
            {locale === "en" ? "Umrah Packages" : `Paket ${tNav("umrah")}`}
          </h1>
          <p className="mt-2 text-[#64748B]">
            {locale === "en"
              ? "Regular Umrah, Umrah Plus Turkey, Dubai, Al-Aqsa, and Ramadan I'tikaf."
              : "Pilihan Umroh Reguler, Umroh Plus Turki, Dubai, Aqsa, hingga Ramadhan I'tikaf."}
          </p>
        </div>
        <PackageCatalogView packages={packages} fixedCategory="umrah" />
      </div>
    </div>
  );
}
