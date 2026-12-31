import React from "react";
import { setRequestLocale } from "next-intl/server";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { opsRepo } from "@/server/repositories/ops.repo";
import { FaqAccordion } from "@/components/marketing/faq-accordion";

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await ensureSeeded();
  const faqs = await opsRepo.getFaqs();

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A] sm:text-4xl">
            {locale === "en" ? "Frequently Asked Questions" : "Pertanyaan yang Sering Diajukan"}
          </h1>
        </div>
        <FaqAccordion items={faqs} />
      </div>
    </div>
  );
}
