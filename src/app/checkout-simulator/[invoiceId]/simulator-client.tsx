"use client";

import React, { useState } from "react";
import { QrCode, Building2, XCircle, ShieldCheck } from "lucide-react";
import { formatIdr } from "@/lib/money";

export function SimulatorClient({
  invoiceId,
  invoiceNumber,
  bookingCode,
  amountIdr,
  locale,
}: {
  invoiceId: string;
  invoiceNumber: string;
  bookingCode: string;
  amountIdr: number;
  locale: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const trigger = async (action: "qris" | "bca_va" | "expired") => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/simulator/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, action }),
      });
      const data = (await res.json()) as { ok?: boolean; redirectUrl?: string; error?: string };
      if (!res.ok || !data.redirectUrl) {
        setError(data.error || "Simulation failed");
        setLoading(false);
        return;
      }
      window.location.assign(data.redirectUrl);
    } catch {
      setError("Simulation request failed");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#121E32] p-4">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-[#C8952A]/40 bg-white p-7 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#DDE3EF] pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF8EF] px-3 py-1 text-xs font-bold text-[#C8952A]">
              <ShieldCheck className="h-3.5 w-3.5" /> Local Xendit Simulator
            </span>
            <h1 className="mt-2 font-serif text-xl font-bold text-[#1D2D4A]">TravelLab Checkout</h1>
          </div>
          <span className="rounded-lg bg-[#F0F2F7] px-2.5 py-1 font-mono text-xs font-semibold text-[#1D2D4A]">
            {locale.toUpperCase()}
          </span>
        </div>

        <div className="space-y-2 rounded-2xl bg-[#F7F8FC] p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-[#64748B]">Invoice</span>
            <span className="font-mono font-semibold text-[#1D2D4A]">{invoiceNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Booking</span>
            <span className="font-mono font-semibold text-[#1D2D4A]">{bookingCode}</span>
          </div>
          <div className="flex justify-between border-t border-[#DDE3EF] pt-2">
            <span className="font-semibold text-[#1D2D4A]">Total (IDR)</span>
            <span className="font-serif text-xl font-bold text-[#C8952A] tabular-nums">
              {formatIdr(amountIdr)}
            </span>
          </div>
        </div>

        {error && <p className="text-sm text-[#C0392B]">{error}</p>}

        <div className="space-y-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => trigger("qris")}
            data-testid="sim-pay-qris"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1D2D4A] px-4 py-3.5 text-sm font-semibold text-white hover:bg-[#253A5E] disabled:opacity-50"
          >
            <QrCode className="h-4 w-4 text-[#E8B44A]" />
            <span>Simulate QRIS</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => trigger("bca_va")}
            data-testid="sim-pay-bca"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#C8952A] px-4 py-3.5 text-sm font-semibold text-white hover:bg-[#B28322] disabled:opacity-50"
          >
            <Building2 className="h-4 w-4" />
            <span>Simulate BCA VA</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => trigger("expired")}
            data-testid="sim-pay-expired"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C0392B]/40 bg-white px-4 py-3 text-sm font-semibold text-[#C0392B] hover:bg-[#C0392B]/10 disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" />
            <span>Simulate Expired</span>
          </button>
        </div>

        <p className="text-center text-xs text-[#64748B]">
          Runs the real TravelLab webhook processor locally (zero-config mode).
        </p>
      </div>
    </div>
  );
}
