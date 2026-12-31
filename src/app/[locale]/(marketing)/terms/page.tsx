import React from "react";
import { setRequestLocale } from "next-intl/server";

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-4xl space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-8 px-4 sm:px-6 lg:px-8">
        <h1 className="font-serif text-3xl font-bold text-[#1D2D4A]">
          {locale === "en" ? "Terms & Conditions" : "Syarat & Ketentuan"}
        </h1>
        <p className="text-sm leading-relaxed text-[#1A1A2E]">
          {locale === "en"
            ? "Seat holds last 15 minutes until down payment (DP) is confirmed. Package prices are locked in the base currency upon DP confirmation. Full settlement is due 45 days prior to departure unless otherwise specified."
            : "Penguncian kursi berlaku selama 15 menit hingga pembayaran Uang Muka (DP) terkonfirmasi. Harga paket terkunci dalam mata uang dasar saat DP diterima. Pelunasan wajib diselesaikan maksimal H-45 sebelum keberangkatan."}
        </p>
      </div>
    </div>
  );
}
