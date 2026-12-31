"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { useLocale } from "next-intl";
import { PriceDisplay } from "@/components/shared/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form-controls";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";
import type { Currency } from "@/types/schemas";

interface LookupResult {
  code: string;
  packageTitle: { id: string; en: string };
  departureDate: string;
  status: string;
  totalSeats: number;
  baseCurrency: Currency;
  totalBase: number;
  paidBase: number;
}

export default function CheckBookingPage() {
  const locale = useLocale();
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState("");

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResult(null);
    const res = await fetch("/api/bookings/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, phone }),
    });
    if (!res.ok) {
      setError(
        locale === "en"
          ? "Booking not found. Please verify your booking code and WhatsApp number."
          : "Pesanan tidak ditemukan. Pastikan kode booking dan nomor WhatsApp sesuai.",
      );
      return;
    }
    setResult((await res.json()) as LookupResult);
  };

  return (
    <div className="bg-[#F7F8FC] py-12">
      <div className="mx-auto max-w-xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A]">
            {locale === "en" ? "Check Booking Status" : "Cek Status Booking"}
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            {locale === "en"
              ? "Enter your booking code (e.g. TL-UMR-2701-8K3D) and registered WhatsApp number."
              : "Masukkan kode booking (contoh: TL-UMR-2701-8K3D) dan nomor WhatsApp terdaftar."}
          </p>
        </div>

        <form
          onSubmit={handleLookup}
          className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6"
        >
          <div>
            <Label htmlFor="cb-code">{locale === "en" ? "Booking Code" : "Kode Booking"}</Label>
            <Input
              id="cb-code"
              required
              placeholder="TL-UMR-2701-8K3D"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="cb-phone">
              {locale === "en" ? "WhatsApp Number" : "Nomor WhatsApp"}
            </Label>
            <Input
              id="cb-phone"
              required
              placeholder="081211112222"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <Button type="submit" variant="gold" className="w-full">
            <Search className="h-4 w-4" />
            <span>{locale === "en" ? "Check Status" : "Cek Pesanan"}</span>
          </Button>
          {error && <p className="text-sm text-[#C0392B]">{error}</p>}
        </form>

        {result && (
          <div className="space-y-3 rounded-2xl border border-[#DDE3EF] bg-white p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-[#1D2D4A]">{result.code}</span>
              <Badge variant="gold">{result.status}</Badge>
            </div>
            <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
              {getLocalizedText(result.packageTitle, locale)}
            </h2>
            <div className="text-sm text-[#64748B]">
              {formatWibDate(result.departureDate, locale)} · {result.totalSeats} pax
            </div>
            <div className="flex items-center justify-between border-t border-[#F0F2F7] pt-3 text-sm">
              <span>{locale === "en" ? "Paid / Total:" : "Dibayar / Total:"}</span>
              <span>
                <PriceDisplay
                  amount={result.paidBase}
                  baseCurrency={result.baseCurrency}
                  className="text-[#1E8449]"
                />{" "}
                /{" "}
                <PriceDisplay
                  amount={result.totalBase}
                  baseCurrency={result.baseCurrency}
                  className="text-[#1D2D4A]"
                />
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
