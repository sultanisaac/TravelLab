"use client";

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Scale, X, ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useCompare } from "@/components/providers/app-providers";
import { Button } from "@/components/ui/button";

export function CompareTray() {
  const { slugs, removeSlug, clearSlugs } = useCompare();
  const tCompare = useTranslations("compare");
  const tCommon = useTranslations("common");
  const pathname = usePathname();

  if (pathname === "/compare") return null;

  return (
    <AnimatePresence>
      {slugs.length > 0 && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          data-testid="compare-tray"
          className="fixed right-20 bottom-4 left-4 z-40 max-w-2xl rounded-2xl border border-[#C8952A]/50 bg-[#1D2D4A] p-3.5 text-white shadow-2xl sm:right-auto sm:left-1/2 sm:-translate-x-1/2"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E8B44A]">
              <Scale className="h-4 w-4" />
              <span>{tCompare("trayTitle", { count: slugs.length })}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {slugs.map((slug) => (
                <motion.span
                  key={slug}
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs"
                >
                  <span className="max-w-[120px] truncate">{slug.replace(/-/g, " ")}</span>
                  <button
                    type="button"
                    onClick={() => removeSlug(slug)}
                    aria-label={`Remove ${slug}`}
                    className="cursor-pointer hover:text-[#E8B44A]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </motion.span>
              ))}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={clearSlugs}
                className="cursor-pointer px-2 py-1 text-xs text-slate-300 hover:text-white"
              >
                {tCommon("clearAll")}
              </button>
              <Button asChild variant="gold" size="sm">
                <Link
                  href={{ pathname: "/compare", query: { p: slugs.join(",") } }}
                  data-testid="compare-tray-cta"
                >
                  <span>{tCommon("compareNow")}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
