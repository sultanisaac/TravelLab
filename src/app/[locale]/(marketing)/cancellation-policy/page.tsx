import React from "react";
import { setRequestLocale } from "next-intl/server";

export default async function CancellationPolicyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-4xl space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-8 px-4 sm:px-6 lg:px-8">
        <h1 className="font-serif text-3xl font-bold text-[#1D2D4A]">
          {locale === "en"
            ? "Cancellation & Refund Policy"
            : "Kebijakan Pembatalan & Pengembalian Dana"}
        </h1>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#1A1A2E]">
          <li>
            {locale === "en"
              ? "More than 90 days before departure: full refund minus administrative fee."
              : "Lebih dari 90 hari sebelum keberangkatan: pengembalian penuh dikurangi biaya administrasi."}
          </li>
          <li>
            {locale === "en"
              ? "45 to 90 days before departure: down payment (DP) is forfeited; remaining balance refunded."
              : "45 hingga 90 hari sebelum keberangkatan: Uang Muka (DP) hangus, sisa dana dikembalikan."}
          </li>
          <li>
            {locale === "en"
              ? "Less than 45 days before departure: refund depends on non-refundable airline, visa, and hotel costs."
              : "Kurang dari 45 hari sebelum keberangkatan: potongan menyesuaikan biaya tiket, visa, dan hotel yang tidak dapat dikembalikan."}
          </li>
        </ul>
      </div>
    </div>
  );
}
