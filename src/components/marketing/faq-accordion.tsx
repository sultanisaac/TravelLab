"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useLocale } from "next-intl";
import { getLocalizedText, cn } from "@/lib/utils";
import type { FaqItem } from "@/types/schemas";

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const locale = useLocale();
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div
            key={item.id}
            className="overflow-hidden rounded-2xl border border-[#DDE3EF] bg-white transition-shadow hover:shadow-sm"
          >
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : item.id)}
              aria-expanded={isOpen}
              className="flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-[#1D2D4A]"
            >
              <span className="text-sm sm:text-base">
                {getLocalizedText(item.question, locale)}
              </span>
              <ChevronDown
                className={cn(
                  "h-5 w-5 shrink-0 text-[#C8952A] transition-transform duration-200",
                  isOpen && "rotate-180",
                )}
              />
            </button>
            {isOpen && (
              <div className="border-t border-[#F0F2F7] px-5 py-4 text-sm leading-relaxed text-[#64748B]">
                {getLocalizedText(item.answer, locale)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
