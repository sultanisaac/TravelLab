"use client";

import React from "react";
import { useLocale } from "next-intl";
import { useCurrency } from "@/components/providers/app-providers";
import { formatDisplayMoney, formatFxTooltip, type Currency } from "@/lib/money";
import { cn } from "@/lib/utils";

export function PriceDisplay({
  amount,
  baseCurrency,
  invoiceMode = false,
  className,
  showFxHint = false,
}: {
  amount: number;
  baseCurrency: Currency;
  invoiceMode?: boolean;
  className?: string;
  showFxHint?: boolean;
}) {
  const { currency, fxRate, fxEffectiveAt } = useCurrency();
  const locale = useLocale();
  const { formatted, converted } = formatDisplayMoney({
    amount,
    baseCurrency,
    displayCurrency: currency,
    fxRate,
    invoiceMode,
  });

  const tooltip = converted ? formatFxTooltip(fxRate, fxEffectiveAt, locale) : undefined;

  return (
    <span
      className={cn("font-serif font-bold tabular-nums", className)}
      title={tooltip}
      data-currency={currency}
    >
      {formatted}
      {showFxHint && converted && (
        <span className="ml-1 font-sans text-[11px] font-normal text-[#64748B]">({tooltip})</span>
      )}
    </span>
  );
}
