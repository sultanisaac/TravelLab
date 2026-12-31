import React from "react";
import Image from "next/image";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { opsRepo } from "@/server/repositories/ops.repo";
import { Badge } from "@/components/ui/badge";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export default async function ArticlesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await ensureSeeded();
  const articles = (await opsRepo.getArticles()).filter((a) => a.published);

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A] sm:text-4xl">
            {locale === "en" ? "Articles & Pilgrim Tips" : "Artikel & Tips Persiapan Ibadah"}
          </h1>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {articles.map((art) => (
            <Link
              key={art.id}
              href={{ pathname: "/articles/[slug]", params: { slug: art.slug } }}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#DDE3EF] bg-white shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="relative h-48 bg-[#1D2D4A]">
                <Image
                  src={art.coverImage}
                  alt={getLocalizedText(art.title, locale)}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <div className="mb-2 flex items-center gap-2 text-xs text-[#64748B]">
                  <Badge variant="goldPale">{art.category}</Badge>
                  <span>{formatWibDate(art.publishedAt, locale)}</span>
                </div>
                <h2 className="font-serif text-xl font-bold text-[#1D2D4A] group-hover:text-[#C8952A]">
                  {getLocalizedText(art.title, locale)}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  {getLocalizedText(art.excerpt, locale)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
