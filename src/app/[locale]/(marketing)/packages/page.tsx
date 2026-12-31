import React from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listEnrichedPackages } from "@/server/services/catalog.service";
import { PackageCatalogView } from "@/components/marketing/package-catalog-view";

export default async function PackagesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; month?: string; city?: string; budget?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const [t, packages] = await Promise.all([getTranslations("packages"), listEnrichedPackages()]);

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A] sm:text-4xl">{t("title")}</h1>
          <p className="mt-2 text-[#64748B]">{t("subtitle")}</p>
        </div>
        <PackageCatalogView packages={packages} initialQuery={query} />
      </div>
    </div>
  );
}
