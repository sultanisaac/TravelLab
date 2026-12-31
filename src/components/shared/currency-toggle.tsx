"use client";

import React from "react";
import { useCurrency } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

export function CurrencyToggle({ light = false }: { light?: boolean }) {
  const { currency, setCurrency } = useCurrency();

  return (
    <div
      role="group"
      aria-label="Currency switcher"
      data-testid="currency-toggle"
      className={cn(
        "inline-flex items-center rounded-full border p-0.5 text-xs font-semibold",
        light
          ? "border-white/25 bg-white/10 text-white"
          : "border-[#DDE3EF] bg-[#F0F2F7] text-[#1D2D4A]",
      )}
    >
      <button
        type="button"
        onClick={() => setCurrency("IDR")}
        aria-pressed={currency === "IDR"}
        data-testid="currency-idr"
        className={cn(
          "cursor-pointer rounded-full px-2.5 py-1.5 transition-colors",
          currency === "IDR"
            ? "bg-[#C8952A] text-white shadow-xs"
            : light
              ? "text-white/80 hover:text-white"
              : "text-[#64748B] hover:text-[#1D2D4A]",
        )}
      >
        IDR
      </button>
      <button
        type="button"
        onClick={() => setCurrency("USD")}
        aria-pressed={currency === "USD"}
        data-testid="currency-usd"
        className={cn(
          "cursor-pointer rounded-full px-2.5 py-1.5 transition-colors",
          currency === "USD"
            ? "bg-[#C8952A] text-white shadow-xs"
            : light
              ? "text-white/80 hover:text-white"
              : "text-[#64748B] hover:text-[#1D2D4A]",
        )}
      >
        USD
      </button>
    </div>
  );
}
