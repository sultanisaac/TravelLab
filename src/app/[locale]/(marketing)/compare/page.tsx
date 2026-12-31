import React from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { listEnrichedPackages } from "@/server/services/catalog.service";
import { opsRepo } from "@/server/repositories/ops.repo";
import { CompareTable } from "@/components/compare/compare-table";

export default async function ComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ p?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const [t, packages, settings] = await Promise.all([
    getTranslations("compare"),
    listEnrichedPackages(),
    opsRepo.getSettings(),
  ]);

  const initialSlugs = query.p
    ? query.p
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 4)
    : [];

  if (initialSlugs.length > 0) {
    await opsRepo.incrFunnel("compare").catch(() => {});
  }

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A] sm:text-4xl">{t("title")}</h1>
          <p className="mt-2 text-[#64748B]">{t("subtitle")}</p>
        </div>

        <CompareTable
          allPackages={packages}
          initialSlugs={initialSlugs}
          whatsappNumber={settings.whatsappNumber}
        />
      </div>
    </div>
  );
}
