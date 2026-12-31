import React from "react";
import { setRequestLocale } from "next-intl/server";
import { opsRepo } from "@/server/repositories/ops.repo";

export default async function AdminCmsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [faqs, articles, doa] = await Promise.all([
    opsRepo.getFaqs(),
    opsRepo.getArticles(),
    opsRepo.getDoaList(),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Bilingual CMS Content (ID & EN)" : "Kelola Konten CMS (ID & EN)"}
      </h1>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
          <div className="text-xs text-[#64748B]">Bilingual FAQs</div>
          <div className="mt-1 font-serif text-2xl font-bold text-[#1D2D4A]">{faqs.length}</div>
        </div>
        <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
          <div className="text-xs text-[#64748B]">Published Articles</div>
          <div className="mt-1 font-serif text-2xl font-bold text-[#1D2D4A]">{articles.length}</div>
        </div>
        <div className="rounded-2xl border border-[#DDE3EF] bg-white p-5">
          <div className="text-xs text-[#64748B]">Manasik & Doa Entries</div>
          <div className="mt-1 font-serif text-2xl font-bold text-[#1D2D4A]">{doa.length}</div>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-[#DDE3EF] bg-white p-6">
        <h2 className="font-serif text-lg font-bold text-[#1D2D4A]">
          Articles (ID / EN Side-by-Side)
        </h2>
        {articles.map((a) => (
          <div key={a.id} className="grid gap-3 rounded-xl bg-[#F7F8FC] p-4 text-xs md:grid-cols-2">
            <div>
              <div className="font-bold text-[#1D2D4A]">[ID] {a.title.id}</div>
              <p className="mt-1 text-[#64748B]">{a.excerpt.id}</p>
            </div>
            <div>
              <div className="font-bold text-[#1D2D4A]">[EN] {a.title.en}</div>
              <p className="mt-1 text-[#64748B]">{a.excerpt.en}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
