import React from "react";
import { BookOpen } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { opsRepo } from "@/server/repositories/ops.repo";
import { Badge } from "@/components/ui/badge";
import { getLocalizedText } from "@/lib/utils";

export default async function ManasikPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await ensureSeeded();
  const doaList = await opsRepo.getDoaList();

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <Badge variant="gold" className="mb-3">
            <BookOpen className="h-3.5 w-3.5" />{" "}
            {locale === "en" ? "Step-by-Step Guide" : "Panduan Ibadah"}
          </Badge>
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A] sm:text-4xl">
            {locale === "en"
              ? "Umrah & Hajj Manasik & Prayer Library"
              : "Panduan Manasik & Kumpulan Doa Umroh & Haji"}
          </h1>
          <p className="mt-2 text-[#64748B]">
            {locale === "en"
              ? "Complete Arabic text, Latin transliteration, and translation ready for offline reading during your trip."
              : "Teks Arab, transliterasi Latin, dan terjemahan lengkap yang ramah dibaca saat menjalankan ibadah."}
          </p>
        </div>

        <div className="space-y-6">
          {doaList.map((item) => (
            <article
              key={item.id}
              className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-serif text-xl font-bold text-[#1D2D4A]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1D2D4A] font-sans text-xs font-bold text-[#E8B44A]">
                    {item.stepOrder}
                  </span>
                  {getLocalizedText(item.title, locale)}
                </span>
                <Badge variant={item.ritual === "umrah" ? "goldPale" : "info"}>
                  {item.ritual === "umrah" ? "Umroh" : "Haji"}
                </Badge>
              </div>
              <p className="text-sm text-[#64748B]">{getLocalizedText(item.description, locale)}</p>
              <div
                dir="rtl"
                className="font-arabic rounded-xl border border-[#E8B44A]/40 bg-[#FDF8EF] p-5 text-right text-2xl leading-loose text-[#1D2D4A] sm:text-3xl"
              >
                {item.arabic}
              </div>
              <div className="text-sm font-medium text-[#2E4A78] italic">{item.latin}</div>
              <div className="border-t border-[#F0F2F7] pt-3 text-sm text-[#1A1A2E]">
                {getLocalizedText(item.translation, locale)}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
