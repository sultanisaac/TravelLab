"use client";

import React, { useState } from "react";
import { LogIn, Shield } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form-controls";

const DEMO_ACCOUNTS = [
  { role: "Jamaah (Ahmad Fauzi)", email: "jamaah@travellab.id", pass: "TravelLabDemo123!" },
  { role: "Jamaah (Siti Rahmawati)", email: "siti@travellab.id", pass: "TravelLabDemo123!" },
  { role: "CS / Sales", email: "cs@travellab.id", pass: "TravelLabDemo123!" },
  { role: "Document Officer", email: "dokumen@travellab.id", pass: "TravelLabDemo123!" },
  { role: "Finance", email: "finance@travellab.id", pass: "TravelLabDemo123!" },
  { role: "Tour Leader", email: "tourleader@travellab.id", pass: "TravelLabDemo123!" },
  { role: "Admin (Owner)", email: "admin@travellab.id", pass: "TravelLabAdmin123!" },
];

export function LoginForm({ showDemoCards }: { showDemoCards: boolean }) {
  const t = useTranslations("auth");
  const tNav = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        redirectPortal?: "/portal" | "/agency" | "/admin";
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Login gagal.");
        setLoading(false);
        return;
      }
      router.push(data.redirectPortal || "/portal");
      router.refresh();
    } catch {
      setError(locale === "en" ? "Unable to sign in." : "Gagal masuk ke akun.");
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLogin(email, password);
  };

  return (
    <div className="grid w-full max-w-4xl items-start gap-6 lg:grid-cols-2">
      <div className="space-y-5 rounded-2xl border border-[#DDE3EF] bg-white p-6 shadow-sm sm:p-8">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
            {t("loginTitle")}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">{t("loginSubtitle")}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="login-email">{t("email")}</Label>
            <Input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <Label htmlFor="login-password" className="mb-0">
                {t("password")}
              </Label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-[#2E4A78] hover:underline"
              >
                {t("forgotPassword")}
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="rounded-xl bg-[#C0392B]/10 px-4 py-2.5 text-sm text-[#C0392B]">
              {error}
            </div>
          )}

          <Button
            type="submit"
            variant="gold"
            className="w-full"
            disabled={loading}
            data-testid="login-submit"
          >
            <LogIn className="h-4 w-4" />
            <span>{loading ? "..." : tNav("login")}</span>
          </Button>
        </form>

        <div className="text-center text-sm text-[#64748B]">
          {t("noAccount")}{" "}
          <Link href="/register" className="font-semibold text-[#1D2D4A] hover:text-[#C8952A]">
            {tNav("register")}
          </Link>
        </div>
      </div>

      {showDemoCards && (
        <div className="space-y-4 rounded-2xl border border-[#E8B44A]/50 bg-[#FDF8EF] p-6">
          <div className="flex items-center gap-2 font-serif text-lg font-bold text-[#1D2D4A]">
            <Shield className="h-5 w-5 text-[#C8952A]" />
            <span>{t("demoAccounts")}</span>
          </div>
          <div className="grid gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={loading}
                onClick={() => void performLogin(acc.email, acc.pass)}
                data-testid={`demo-login-${acc.email}`}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-[#DDE3EF] bg-white px-4 py-2.5 text-left transition-colors hover:border-[#C8952A] hover:bg-[#FDF8EF]"
              >
                <div>
                  <div className="text-sm font-semibold text-[#1D2D4A]">{acc.role}</div>
                  <div className="text-xs text-[#64748B]">{acc.email}</div>
                </div>
                <span className="rounded-full bg-[#1D2D4A] px-3 py-1 text-xs font-semibold text-white">
                  {tNav("login")}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
