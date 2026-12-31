"use client";

import React from "react";
import { Scale, Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCompare } from "@/components/providers/app-providers";
import { Button } from "@/components/ui/button";

export function CompareButtonClient({ slug }: { slug: string }) {
  const { hasSlug, toggleSlug, slugs } = useCompare();
  const tCommon = useTranslations("common");
  const isCompared = hasSlug(slug);

  return (
    <Button
      type="button"
      variant={isCompared ? "gold" : "outline"}
      size="sm"
      disabled={!isCompared && slugs.length >= 4}
      onClick={() => toggleSlug(slug)}
      data-testid={`detail-compare-${slug}`}
    >
      {isCompared ? <Check className="h-4 w-4" /> : <Scale className="h-4 w-4" />}
      <span>{isCompared ? tCommon("compareAdded") : tCommon("compareAdd")}</span>
    </Button>
  );
}
