import React from "react";
import { setRequestLocale } from "next-intl/server";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { PackagePriceRow } from "@/components/admin/admin-clients";

export default async function AdminPackagesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const packages = await packagesRepo.listAll();

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Packages & Pricing Management" : "Kelola Paket & Harga"}
      </h1>
      <div className="space-y-3">
        {packages.map((pkg) => (
          <PackagePriceRow key={pkg.id} pkg={pkg} />
        ))}
      </div>
    </div>
  );
}
