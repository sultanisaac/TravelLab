"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

function VerifyEmailInner() {
  const locale = useLocale();
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((r) => setStatus(r.ok ? "ok" : "error"))
      .catch(() => setStatus("error"));
  }, [token]);

  return (
    <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-8 text-center">
      {status === "loading" && <p className="text-sm text-[#64748B]">Verifying...</p>}
      {status === "ok" && (
        <>
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#1E8449]" />
          <h1 className="font-serif text-2xl font-bold text-[#1D2D4A]">
            {locale === "en" ? "Email Verified" : "Email Terverifikasi"}
          </h1>
          <Button asChild variant="gold" className="w-full">
            <Link href="/portal">
              {locale === "en" ? "Open Jamaah Portal" : "Buka Portal Jamaah"}
            </Link>
          </Button>
        </>
      )}
      {status === "error" && (
        <>
          <AlertCircle className="mx-auto h-10 w-10 text-[#C0392B]" />
          <h1 className="font-serif text-2xl font-bold text-[#1D2D4A]">
            {locale === "en" ? "Invalid or Expired Link" : "Tautan Tidak Valid atau Kedaluwarsa"}
          </h1>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">{locale === "en" ? "Sign In" : "Masuk"}</Link>
          </Button>
        </>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading...</div>}>
      <VerifyEmailInner />
    </Suspense>
  );
}
