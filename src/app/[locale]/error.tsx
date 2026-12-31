"use client";

import React from "react";
import { useLocale } from "next-intl";
import { Button } from "@/components/ui/button";

export default function LocaleError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = useLocale();
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[#F7F8FC] p-6">
      <div className="max-w-md space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-8 text-center shadow-sm">
        <h2 className="font-serif text-2xl font-bold text-[#1D2D4A]">
          {locale === "en" ? "Something Went Wrong" : "Terjadi Kendala Sementara"}
        </h2>
        <p className="text-sm text-[#64748B]">
          {locale === "en"
            ? "We encountered an unexpected error. Please try refreshing."
            : "Mohon maaf, halaman mengalami gangguan sementara. Silakan coba kembali."}
        </p>
        <Button type="button" variant="gold" onClick={() => reset()}>
          {locale === "en" ? "Try Again" : "Coba Lagi"}
        </Button>
      </div>
    </div>
  );
}
