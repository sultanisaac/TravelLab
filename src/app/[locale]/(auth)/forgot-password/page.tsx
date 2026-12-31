"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form-controls";

export default function ForgotPasswordPage() {
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, locale }),
    });
    setSent(true);
  };

  return (
    <div className="w-full max-w-md space-y-5 rounded-2xl border border-[#DDE3EF] bg-white p-6 shadow-sm sm:p-8">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A]">
        {locale === "en" ? "Forgot Password" : "Lupa Kata Sandi"}
      </h1>
      {sent ? (
        <div className="space-y-3 text-sm text-[#1E8449]">
          <CheckCircle2 className="h-8 w-8" />
          <p>
            {locale === "en"
              ? "If the email is registered, a password reset link (valid 1 hour) has been sent."
              : "Jika email terdaftar, tautan atur ulang kata sandi (berlaku 1 jam) telah dikirimkan."}
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">{locale === "en" ? "Back to Sign In" : "Kembali ke Masuk"}</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="fp-email">Email</Label>
            <Input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Button type="submit" variant="gold" className="w-full">
            {locale === "en" ? "Send Reset Link" : "Kirim Tautan Reset"}
          </Button>
        </form>
      )}
    </div>
  );
}
