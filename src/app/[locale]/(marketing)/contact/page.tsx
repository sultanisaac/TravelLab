import React from "react";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { opsRepo } from "@/server/repositories/ops.repo";
import { ContactForm } from "@/components/marketing/contact-form";
import { getLocalizedText } from "@/lib/utils";

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await ensureSeeded();
  const settings = await opsRepo.getSettings();

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="space-y-5">
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A] sm:text-4xl">
            {locale === "en" ? "Contact TravelLab" : "Hubungi Kami"}
          </h1>
          <p className="text-[#64748B]">
            {locale === "en"
              ? "Consult on Umrah, Special Hajj, corporate groups, or Badal Umrah/Hajj with our dedicated advisors."
              : "Konsultasikan rencana Umroh, Haji Khusus, grup perusahaan, maupun Badal Umroh/Haji bersama tim kami."}
          </p>
          <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6 text-sm text-[#1A1A2E]">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#C8952A]" />
              <span>{getLocalizedText(settings.officeAddress, locale)}</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 shrink-0 text-[#C8952A]" />
              <span>{settings.phone}</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 shrink-0 text-[#C8952A]" />
              <span>{settings.email}</span>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 shrink-0 text-[#C8952A]" />
              <span>{getLocalizedText(settings.officeHours, locale)}</span>
            </div>
          </div>
        </div>
        <ContactForm />
      </div>
    </div>
  );
}
