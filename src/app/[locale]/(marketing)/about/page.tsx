import React from "react";
import { ShieldCheck, Building2, ExternalLink, Landmark } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { opsRepo } from "@/server/repositories/ops.repo";
import { LicenseBadge } from "@/components/marketing/badges";
import { getLocalizedText } from "@/lib/utils";

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await ensureSeeded();
  const settings = await opsRepo.getSettings();

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#1D2D4A] p-8 text-white sm:p-12">
          <LicenseBadge ppiuNumber={settings.ppiuNumber} pihkNumber={settings.pihkNumber} />
          <h1 className="mt-5 font-serif text-3xl font-bold sm:text-4xl">
            {locale === "en" ? `About ${settings.brandName}` : `Tentang ${settings.brandName}`}
          </h1>
          <p className="mt-3 max-w-3xl leading-relaxed text-slate-200">
            {locale === "en"
              ? `${settings.legalName} is a dedicated Indonesian Umrah, Special Hajj, and Halal Tour agency committed to full transparency in flight schedules, hotel distances, installment tracking, and UU PDP personal data protection.`
              : `${settings.legalName} adalah penyelenggara resmi Umroh, Haji Khusus, dan Tour Halal yang mengutamakan amanah, transparansi jadwal terbang, jarak hotel, cicilan bebas bunga, serta perlindungan data pribadi sesuai UU PDP.`}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6">
            <div className="flex items-center gap-2 font-serif text-xl font-bold text-[#1D2D4A]">
              <ShieldCheck className="h-5 w-5 text-[#C8952A]" />
              <span>{locale === "en" ? "Licenses & Accreditation" : "Legalitas & Izin Resmi"}</span>
            </div>
            <ul className="space-y-2.5 text-sm text-[#1A1A2E]">
              <li>
                <strong>Badan Hukum:</strong> {settings.legalName}
              </li>
              <li>
                <strong>Izin PPIU Kemenag:</strong> {settings.ppiuNumber}
              </li>
              <li>
                <strong>Izin PIHK Kemenag:</strong> {settings.pihkNumber}
              </li>
              <li>
                <strong>Keanggotaan:</strong> {settings.memberships.join(", ")}
              </li>
            </ul>
            <a
              href={settings.siskopatuhUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E4A78] hover:underline"
            >
              <span>
                {locale === "en"
                  ? "Verify on Kemenag SISKOPATUH"
                  : "Verifikasi di SISKOPATUH Kemenag"}
              </span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6">
            <div className="flex items-center gap-2 font-serif text-xl font-bold text-[#1D2D4A]">
              <Building2 className="h-5 w-5 text-[#C8952A]" />
              <span>{locale === "en" ? "Head Office" : "Kantor Pusat"}</span>
            </div>
            <p className="text-sm text-[#1A1A2E]">
              {getLocalizedText(settings.officeAddress, locale)}
            </p>
            <p className="text-sm text-[#64748B]">
              {getLocalizedText(settings.officeHours, locale)}
            </p>
            <p className="text-sm font-semibold text-[#1D2D4A]">
              {settings.phone} · {settings.email}
            </p>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6">
          <div className="flex items-center gap-2 font-serif text-xl font-bold text-[#1D2D4A]">
            <Landmark className="h-5 w-5 text-[#C8952A]" />
            <span>
              {locale === "en" ? "Official Company Bank Accounts" : "Rekening Resmi Perusahaan"}
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {settings.bankAccounts.map((acc) => (
              <div
                key={acc.accountNumber}
                className="rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] p-4"
              >
                <div className="text-xs font-semibold text-[#C8952A]">{acc.bank}</div>
                <div className="mt-1 font-mono text-base font-bold text-[#1D2D4A]">
                  {acc.accountNumber}
                </div>
                <div className="mt-1 text-xs text-[#64748B]">a.n. {acc.accountHolder}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
