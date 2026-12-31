import React from "react";
import { setRequestLocale } from "next-intl/server";

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-4xl space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-8 px-4 sm:px-6 lg:px-8">
        <h1 className="font-serif text-3xl font-bold text-[#1D2D4A]">
          {locale === "en"
            ? "Privacy Policy (UU PDP Law No. 27/2022)"
            : "Kebijakan Privasi (Selaras UU PDP No. 27/2022)"}
        </h1>
        <p className="text-sm leading-relaxed text-[#1A1A2E]">
          {locale === "en"
            ? "PT TravelLab Wisata Nusantara processes personal data (including NIK, passport numbers, family relations, and medical notes) solely for flight ticketing, official Umrah/Hajj/tourist visa processing, hotel rooming, and pilgrim safety."
            : "PT TravelLab Wisata Nusantara memproses data pribadi jamaah (termasuk NIK, nomor paspor, hubungan mahram/keluarga, dan catatan medis) semata-mata untuk penerbitan tiket, pengurusan visa resmi, akomodasi, serta keselamatan jamaah."}
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm text-[#64748B]">
          <li>
            {locale === "en"
              ? "AES-256-GCM encryption for NIK, passport numbers, and medical records."
              : "Enkripsi AES-256-GCM untuk NIK, nomor paspor, dan catatan medis."}
          </li>
          <li>
            {locale === "en"
              ? "Uploaded passport and ID files are never exposed via public URLs; served exclusively through authenticated access checks."
              : "Berkas paspor dan KTP tidak pernah dipublikasikan melalui tautan publik dan hanya diakses oleh pihak berwenang."}
          </li>
          <li>
            {locale === "en"
              ? "Pilgrims may export their data in JSON format or submit a data deletion request directly from the Jamaah Portal."
              : "Jamaah berhak mengunduh salinan data (JSON) atau mengajukan penghapusan data langsung melalui Portal Jamaah."}
          </li>
        </ul>
      </div>
    </div>
  );
}
