import React from "react";
import { CheckCircle2 } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { SavingsLeadForm } from "@/components/marketing/savings-lead-form";

export default async function UmrahSavingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const benefits =
    locale === "en"
      ? [
          "Save flexibly every month without locking a departure date yet.",
          "100% transparent savings ledger accessible anytime inside your Jamaah Portal.",
          "Convert your savings balance directly into a Down Payment (DP) whenever you choose a package.",
          "Zero administrative penalty and clear refund rules.",
        ]
      : [
          "Menabung fleksibel setiap bulan tanpa harus langsung memilih tanggal keberangkatan.",
          "Buku tabungan 100% transparan yang dapat dipantau kapan saja melalui Portal Jamaah.",
          "Saldo tabungan dapat langsung dikonversi menjadi Uang Muka (DP) saat Anda siap memilih paket.",
          "Bebas riba, bebas denda keterlambatan, dan transparan.",
        ];

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto grid max-w-5xl items-start gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="space-y-5">
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A] sm:text-4xl">
            {locale === "en" ? "TravelLab Umrah Savings Plan" : "Program Tabungan Umroh TravelLab"}
          </h1>
          <p className="leading-relaxed text-[#64748B]">
            {locale === "en"
              ? "Realize your dream of visiting the Holy Lands step by step. Build your dedicated Umrah fund with full accountability."
              : "Wujudkan niat suci menuju Baitullah secara terencana dan ringan. Saldo tabungan Anda tercatat rapi dan siap digunakan untuk mengunci kursi."}
          </p>
          <ul className="space-y-3 text-sm text-[#1A1A2E]">
            {benefits.map((b, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#C8952A]" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
        <SavingsLeadForm />
      </div>
    </div>
  );
}
