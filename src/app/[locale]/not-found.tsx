import React from "react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export default function LocaleNotFound() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center bg-[#F7F8FC] p-6">
      <div className="max-w-md space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-8 text-center shadow-sm">
        <div className="font-serif text-5xl font-bold text-[#C8952A]">404</div>
        <h1 className="font-serif text-2xl font-bold text-[#1D2D4A]">Halaman Tidak Ditemukan</h1>
        <p className="text-sm text-[#64748B]">
          Maaf, tautan yang Anda tuju tidak tersedia atau telah dipindahkan.
        </p>
        <Button asChild variant="gold">
          <Link href="/">Kembali ke Beranda</Link>
        </Button>
      </div>
    </div>
  );
}
