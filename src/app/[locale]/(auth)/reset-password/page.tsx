"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form-controls";

function ResetPasswordInner() {
  const locale = useLocale();
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error || "Reset gagal.");
      return;
    }
    setDone(true);
  };

  return (
    <div className="w-full max-w-md space-y-5 rounded-2xl border border-[#DDE3EF] bg-white p-6 shadow-sm sm:p-8">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A]">
        {locale === "en" ? "Set New Password" : "Buat Kata Sandi Baru"}
      </h1>
      {done ? (
        <div className="space-y-3 text-sm text-[#1E8449]">
          <CheckCircle2 className="h-8 w-8" />
          <p>
            {locale === "en"
              ? "Your password has been updated and all previous sessions were signed out."
              : "Kata sandi Anda telah diperbarui dan seluruh sesi sebelumnya telah dikeluarkan."}
          </p>
          <Button asChild variant="gold" className="w-full">
            <Link href="/login">{locale === "en" ? "Sign In Now" : "Masuk Sekarang"}</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="rp-pw">{locale === "en" ? "New Password" : "Kata Sandi Baru"}</Label>
            <Input
              id="rp-pw"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-[#C0392B]">{error}</p>}
          <Button type="submit" variant="gold" className="w-full">
            {locale === "en" ? "Update Password" : "Simpan Kata Sandi"}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading...</div>}>
      <ResetPasswordInner />
    </Suspense>
  );
}
