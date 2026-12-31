"use client";

import React, { useMemo, useState } from "react";
import { Calculator, CheckCircle2, Send } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCurrency } from "@/components/providers/app-providers";
import { PriceDisplay } from "@/components/shared/price-display";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form-controls";
import { splitInstallments } from "@/lib/money";
import { getLocalizedText } from "@/lib/utils";
import type { Package, RoomType } from "@/types/schemas";

export function InstallmentCalculator({ packages }: { packages: Package[] }) {
  const locale = useLocale();
  const t = useTranslations("home");
  const { currency } = useCurrency();

  const [selectedSlug, setSelectedSlug] = useState(packages[0]?.slug ?? "");
  const [roomType, setRoomType] = useState<RoomType>("quad");
  const [pax, setPax] = useState(2);
  const [months, setMonths] = useState(6);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const selectedPkg = useMemo(
    () => packages.find((p) => p.slug === selectedSlug) ?? packages[0],
    [packages, selectedSlug],
  );

  const calc = useMemo(() => {
    if (!selectedPkg) return null;
    const unitPrice =
      roomType === "single"
        ? (selectedPkg.pricing.single ?? selectedPkg.pricing.double)
        : selectedPkg.pricing[roomType];
    const total = unitPrice * pax;
    const dp =
      selectedPkg.dpRule.mode === "fixed_per_pax"
        ? selectedPkg.dpRule.amount * pax
        : Math.round((total * selectedPkg.dpRule.amount) / 100);
    const remaining = Math.max(0, total - dp);
    const installments = splitInstallments(remaining, months);
    return {
      total,
      dp,
      remaining,
      monthly: installments[0] ?? 0,
      baseCurrency: selectedPkg.baseCurrency,
    };
  }, [selectedPkg, roomType, pax, months]);

  const handleLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName.trim() || !leadPhone.trim() || !selectedPkg) return;
    await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "calculator",
        name: leadName,
        phone: leadPhone,
        packageSlug: selectedPkg.slug,
        message: `Simulasi cicilan ${pax} pax, kamar ${roomType}, tenor ${months} bulan (${currency})`,
      }),
    });
    setSubmitted(true);
  };

  if (!selectedPkg || !calc) return null;

  return (
    <div className="rounded-3xl border border-[#DDE3EF] bg-white p-6 shadow-[0_4px_24px_rgba(29,45,74,0.1)] sm:p-8">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FDF8EF] px-3 py-1 text-xs font-semibold text-[#C8952A]">
            <Calculator className="h-4 w-4" />
            <span>
              {locale === "en"
                ? "Interest-Free Installment Estimator"
                : "Simulasi Cicilan Tanpa Bunga"}
            </span>
          </div>
          <h3 className="font-serif text-2xl font-bold text-[#1D2D4A]">{t("calcTitle")}</h3>
          <p className="text-sm text-[#64748B]">{t("calcSubtitle")}</p>

          <div className="grid gap-4 pt-2 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="calc-pkg">{locale === "en" ? "Select Package" : "Pilih Paket"}</Label>
              <Select
                id="calc-pkg"
                value={selectedSlug}
                onChange={(e) => setSelectedSlug(e.target.value)}
              >
                {packages.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {getLocalizedText(p.title, locale)} ({p.baseCurrency})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="calc-room">{locale === "en" ? "Room Type" : "Tipe Kamar"}</Label>
              <Select
                id="calc-room"
                value={roomType}
                onChange={(e) => setRoomType(e.target.value as RoomType)}
              >
                <option value="quad">Quad (Ber-4)</option>
                <option value="triple">Triple (Ber-3)</option>
                <option value="double">Double (Ber-2)</option>
                <option value="single">Single (Sendiri)</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="calc-pax">
                {locale === "en" ? "Number of Pilgrims" : "Jumlah Jamaah"}
              </Label>
              <Input
                id="calc-pax"
                type="number"
                min={1}
                max={20}
                value={pax}
                onChange={(e) => setPax(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="calc-months">
                {locale === "en"
                  ? `Installment Period: ${months} months`
                  : `Tenor Cicilan: ${months} bulan`}
              </Label>
              <input
                id="calc-months"
                type="range"
                min={2}
                max={selectedPkg.dpRule.maxInstallments}
                value={months}
                onChange={(e) => setMonths(Number(e.target.value))}
                className="w-full accent-[#C8952A]"
              />
            </div>
          </div>
        </div>

        {/* Result + Lead capture */}
        <div className="flex flex-col justify-between rounded-2xl bg-[#1D2D4A] p-6 text-white">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <span className="text-sm text-slate-300">
                {locale === "en" ? "Total Package Estimate" : "Estimasi Total Paket"}
              </span>
              <PriceDisplay
                amount={calc.total}
                baseCurrency={calc.baseCurrency}
                className="text-xl text-white"
              />
            </div>
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <span className="text-sm text-slate-300">
                {locale === "en" ? "Down Payment (DP) to Lock Seats" : "Uang Muka (DP) Kunci Kursi"}
              </span>
              <PriceDisplay
                amount={calc.dp}
                baseCurrency={calc.baseCurrency}
                className="text-xl text-[#E8B44A]"
              />
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <div className="text-xs tracking-wider text-slate-300 uppercase">
                {locale === "en"
                  ? `Estimated Monthly Installment (${months}x)`
                  : `Estimasi Cicilan Bulanan (${months}x)`}
              </div>
              <div className="mt-1">
                <PriceDisplay
                  amount={calc.monthly}
                  baseCurrency={calc.baseCurrency}
                  className="text-3xl text-[#E8B44A]"
                />
                <span className="ml-1.5 text-xs text-slate-300">
                  / {locale === "en" ? "month" : "bulan"}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-white/15 pt-5">
            {submitted ? (
              <div className="flex items-center gap-2 rounded-xl bg-[#1E8449]/25 p-3 text-sm text-emerald-100">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
                <span>
                  {locale === "en"
                    ? "Thank you! Our consultant will send this installment plan to your WhatsApp."
                    : "Terima kasih! Konsultan kami akan mengirimkan rincian simulasi ke WhatsApp Anda."}
                </span>
              </div>
            ) : (
              <form onSubmit={handleLead} className="space-y-2.5">
                <div className="text-xs font-semibold text-[#FDF8EF]">
                  {locale === "en"
                    ? "Send this installment breakdown to WhatsApp:"
                    : "Kirim rincian cicilan ini ke WhatsApp saya:"}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    placeholder={locale === "en" ? "Your Name" : "Nama Lengkap"}
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    required
                    className="bg-white/95 text-[#1A1A2E]"
                  />
                  <Input
                    placeholder="0812xxxx"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    required
                    className="bg-white/95 text-[#1A1A2E]"
                  />
                </div>
                <Button type="submit" variant="gold" className="w-full">
                  <Send className="h-4 w-4" />
                  <span>
                    {locale === "en" ? "Request Free Consultation" : "Minta Rincian via WhatsApp"}
                  </span>
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
