import React from "react";
import { Star, Video, CheckCircle2 } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { opsRepo } from "@/server/repositories/ops.repo";
import { Badge } from "@/components/ui/badge";
import { getLocalizedText } from "@/lib/utils";

export default async function TestimonialsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  await ensureSeeded();
  const reviews = await opsRepo.listReviews({ approvedOnly: true });

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A] sm:text-4xl">
            {locale === "en" ? "Pilgrim Testimonials" : "Testimoni Jamaah TravelLab"}
          </h1>
          <p className="mt-2 text-[#64748B]">
            {locale === "en"
              ? "Authentic stories from families who traveled with us to Makkah, Madinah, and Halal Tour destinations."
              : "Kisah nyata para jamaah dan keluarga yang telah berangkat bersama TravelLab."}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex text-[#C8952A]">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-[#C8952A]" />
                  ))}
                </div>
                <div className="flex gap-2">
                  {rev.verifiedJamaah && (
                    <Badge variant="success">
                      <CheckCircle2 className="h-3 w-3" />{" "}
                      {locale === "en" ? "Verified Pilgrim" : "Jamaah Terverifikasi"}
                    </Badge>
                  )}
                  {rev.videoUrl && (
                    <Badge variant="goldPale">
                      <Video className="h-3 w-3" /> Video
                    </Badge>
                  )}
                </div>
              </div>
              <p className="leading-relaxed text-[#1A1A2E]">
                &ldquo;{getLocalizedText(rev.comment, locale)}&rdquo;
              </p>
              <div className="border-t border-[#F0F2F7] pt-3">
                <div className="font-semibold text-[#1D2D4A]">{rev.authorName}</div>
                <div className="text-xs text-[#64748B]">{rev.authorCity}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
