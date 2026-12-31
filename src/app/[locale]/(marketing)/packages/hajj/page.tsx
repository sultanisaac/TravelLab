import React from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listEnrichedPackages } from "@/server/services/catalog.service";
import { PackageCatalogView } from "@/components/marketing/package-catalog-view";

export default async function HajjPackagesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [tNav, packages] = await Promise.all([
    getTranslations("nav"),
    listEnrichedPackages({ category: "hajj" }),
  ]);

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A] sm:text-4xl">
            {locale === "en" ? "Hajj Packages" : `Paket ${tNav("hajj")}`}
          </h1>
          <p className="mt-2 text-[#64748B]">
            {locale === "en"
              ? "Official Kemenag PIHK Special Hajj and immediate-departure Hajj Furoda."
              : "Haji Khusus resmi PIHK Kementerian Agama RI dan Haji Furoda langsung berangkat."}
          </p>
        </div>
        <PackageCatalogView packages={packages} fixedCategory="hajj" />
      </div>
    </div>
  );
}
