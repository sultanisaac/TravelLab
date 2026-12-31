import React from "react";
import { Compass, MapPin, Phone, Mail, ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PrototypeBanner } from "@/components/shared/prototype-banner";
import { getLocalizedText } from "@/lib/utils";
import type { BusinessSettings } from "@/types/schemas";

export async function Footer({ settings, locale }: { settings: BusinessSettings; locale: string }) {
  const tNav = await getTranslations("nav");
  const tFooter = await getTranslations("footer");

  return (
    <footer className="border-t border-white/10 bg-[#121E32] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-10">
          <PrototypeBanner placement="footer" />
        </div>
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand & Licenses */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C8952A] text-white">
                <Compass className="h-5 w-5" />
              </span>
              <div>
                <div className="font-serif text-xl font-bold">{settings.brandName}</div>
                <div className="text-xs text-[#E8B44A]">{settings.legalName}</div>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-300">{tFooter("tagline")}</p>
            <div className="space-y-1 rounded-xl border border-[#C8952A]/40 bg-[#1D2D4A] p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[#E8B44A]">
                <ShieldCheck className="h-4 w-4" />
                <span>
                  PPIU {settings.ppiuNumber} · PIHK {settings.pihkNumber}
                </span>
              </div>
              <div className="text-slate-300">{settings.memberships.join(" · ")}</div>
            </div>
          </div>

          {/* Services */}
          <div>
            <h4 className="mb-4 font-serif text-base font-bold text-[#E8B44A]">
              {tFooter("services")}
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <Link href="/packages/umrah" className="hover:text-white">
                  {tNav("umrah")}
                </Link>
              </li>
              <li>
                <Link href="/packages/hajj" className="hover:text-white">
                  {tNav("hajj")}
                </Link>
              </li>
              <li>
                <Link href="/packages/halal-tour" className="hover:text-white">
                  {tNav("halalTour")}
                </Link>
              </li>
              <li>
                <Link href="/departures" className="hover:text-white">
                  {tNav("departures")}
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-white">
                  {tNav("compare")}
                </Link>
              </li>
              <li>
                <Link href="/umrah-savings" className="hover:text-white">
                  {tNav("savings")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="mb-4 font-serif text-base font-bold text-[#E8B44A]">
              {tFooter("quickLinks")}
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <Link href="/manasik" className="hover:text-white">
                  {tNav("manasik")}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white">
                  {tNav("about")}
                </Link>
              </li>
              <li>
                <Link href="/testimonials" className="hover:text-white">
                  {tNav("testimonials")}
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="hover:text-white">
                  {tNav("gallery")}
                </Link>
              </li>
              <li>
                <Link href="/articles" className="hover:text-white">
                  {tNav("articles")}
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-white">
                  {tNav("faq")}
                </Link>
              </li>
              <li>
                <Link href="/check-booking" className="hover:text-white">
                  {tNav("checkBooking")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Legal */}
          <div className="space-y-3 text-sm text-slate-300">
            <h4 className="mb-4 font-serif text-base font-bold text-[#E8B44A]">
              {tNav("contact")}
            </h4>
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C8952A]" />
              <span>{getLocalizedText(settings.officeAddress, locale)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-[#C8952A]" />
              <span>{settings.phone}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-[#C8952A]" />
              <span>{settings.email}</span>
            </div>
            <div className="space-y-1.5 border-t border-white/10 pt-3 text-xs">
              <Link href="/privacy" className="block hover:text-white">
                {tFooter("privacy")}
              </Link>
              <Link href="/terms" className="block hover:text-white">
                {tFooter("terms")}
              </Link>
              <Link href="/cancellation-policy" className="block hover:text-white">
                {tFooter("cancellation")}
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <div>
            © {new Date().getFullYear()} {settings.legalName}. {tFooter("rights")}
          </div>
          <div>{getLocalizedText(settings.officeHours, locale)}</div>
        </div>
      </div>
    </footer>
  );
}
