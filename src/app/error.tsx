"use client";

import React from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-md space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-8 text-center shadow-sm">
        <h2 className="font-serif text-2xl font-bold text-[#1D2D4A]">Terjadi Kendala Sementara</h2>
        <p className="text-sm text-[#64748B]">
          Mohon maaf, halaman mengalami gangguan sementara. Silakan muat ulang.
        </p>
        <Button type="button" variant="gold" onClick={() => reset()}>
          Coba Lagi
        </Button>
      </div>
    </div>
  );
}
