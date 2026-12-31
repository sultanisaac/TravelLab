"use client";

import React from "react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export function SeatsLeftBar({
  quota,
  available,
  status,
  compact = false,
}: {
  quota: number;
  available: number;
  status?: string;
  compact?: boolean;
}) {
  const t = useTranslations("common");
  const safeQuota = Math.max(1, quota);
  const soldOrHeld = Math.max(0, safeQuota - available);
  const fillPct = Math.min(100, Math.round((soldOrHeld / safeQuota) * 100));
  const isFull = available <= 0 || status === "full";
  const isAlmostFull = !isFull && (available <= 10 || status === "almost_full");

  return (
    <div className={cn("w-full", compact ? "space-y-1" : "space-y-1.5")}>
      <div className="flex items-center justify-between text-xs font-semibold">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5",
            isFull
              ? "bg-[#C0392B]/15 text-[#C0392B]"
              : isAlmostFull
                ? "animate-pulse bg-[#F59E0B]/15 text-[#92400E]"
                : "bg-[#1E8449]/15 text-[#1E8449]",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isFull ? "bg-[#C0392B]" : isAlmostFull ? "bg-[#F59E0B]" : "bg-[#1E8449]",
            )}
          />
          {isFull ? t("soldOut") : t("seatsLeft", { count: available })}
        </span>
        <span className="text-[#64748B] tabular-nums">
          {soldOrHeld}/{safeQuota}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F0F2F7]">
        <motion.div
          initial={{ width: 0 }}
          whileInView={{ width: `${fillPct}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
          className={cn(
            "h-full rounded-full",
            isFull ? "bg-[#C0392B]" : isAlmostFull ? "bg-[#C8952A]" : "bg-[#1D2D4A]",
          )}
        />
      </div>
    </div>
  );
}
