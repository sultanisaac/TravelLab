"use client";

import React, { useState } from "react";
import { UserPlus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form-controls";

export default function RegisterPage() {
  const t = useTranslations("auth");
  const tNav = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password, locale }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Pendaftaran gagal.");
        setLoading(false);
        return;
      }
      router.push("/portal");
      router.refresh();
    } catch {
      setError("Pendaftaran gagal.");
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-5 rounded-2xl border border-[#DDE3EF] bg-white p-6 shadow-sm sm:p-8">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
          {t("registerTitle")}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">{t("registerSubtitle")}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="reg-name">{t("name")}</Label>
          <Input id="reg-name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="reg-email">{t("email")}</Label>
          <Input
            id="reg-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="reg-phone">{t("phone")}</Label>
          <Input
            id="reg-phone"
            required
            placeholder="0812xxxx"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="reg-password">{t("password")}</Label>
          <Input
            id="reg-password"
            type="password"
            required
            minLength={8}
            placeholder={
              locale === "en" ? "Min 8 chars, letter + number" : "Min 8 karakter, huruf & angka"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && (
          <div className="rounded-xl bg-[#C0392B]/10 px-4 py-2.5 text-sm text-[#C0392B]">
            {error}
          </div>
        )}

        <Button type="submit" variant="gold" className="w-full" disabled={loading}>
          <UserPlus className="h-4 w-4" />
          <span>{loading ? "..." : tNav("register")}</span>
        </Button>
      </form>

      <div className="text-center text-sm text-[#64748B]">
        {t("haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-[#1D2D4A] hover:text-[#C8952A]">
          {tNav("login")}
        </Link>
      </div>
    </div>
  );
}
