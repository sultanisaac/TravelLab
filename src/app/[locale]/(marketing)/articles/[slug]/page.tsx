import React from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { opsRepo } from "@/server/repositories/ops.repo";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  await ensureSeeded();

  const articles = await opsRepo.getArticles();
  const article = articles.find((a) => a.slug === slug);
  if (!article) notFound();

  const title = getLocalizedText(article.title, locale);
  const body = getLocalizedText(article.body, locale);

  return (
    <article className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 lg:px-8">
        <Link
          href="/articles"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2E4A78] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{locale === "en" ? "Back to Articles" : "Kembali ke Artikel"}</span>
        </Link>

        <h1 className="font-serif text-3xl leading-tight font-bold text-[#1D2D4A] sm:text-4xl">
          {title}
        </h1>
        <div className="text-sm text-[#64748B]">
          {article.author} · {formatWibDate(article.publishedAt, locale)}
        </div>

        <div className="relative h-64 overflow-hidden rounded-2xl bg-[#1D2D4A] sm:h-80">
          <Image src={article.coverImage} alt={title} fill className="object-cover" />
        </div>

        <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6 leading-relaxed text-[#1A1A2E] sm:p-8">
          {body.split("\n\n").map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>
      </div>
    </article>
  );
}
