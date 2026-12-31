"use client";

import React, { useState } from "react";
import { LogIn, Shield, Users, Briefcase, Crown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form-controls";

interface DemoAccount {
  label: string;
  descId: string;
  descEn: string;
  email: string;
  pass: string;
}

const DEMO_GROUPS: Array<{
  key: "jamaah" | "agency" | "admin";
  titleKey: "groupJamaah" | "groupAgency" | "groupAdmin";
  icon: "jamaah" | "agency" | "admin";
  accounts: DemoAccount[];
}> = [
  {
    key: "jamaah",
    titleKey: "groupJamaah",
    icon: "jamaah",
    accounts: [
      {
        label: "Bapak Ahmad Fauzi",
        descId: "Jamaah keluarga (3 pax, cicilan berjalan)",
        descEn: "Family pilgrim (3 pax, installments in progress)",
        email: "jamaah@travellab.id",
        pass: "TravelLabDemo123!",
      },
      {
        label: "Ibu Siti Rahmawati",
        descId: "Jamaah lunas (E-Visa sudah terbit)",
        descEn: "Paid-in-full pilgrim (E-Visa issued)",
        email: "siti@travellab.id",
        pass: "TravelLabDemo123!",
      },
    ],
  },
  {
    key: "agency",
    titleKey: "groupAgency",
    icon: "agency",
    accounts: [
      {
        label: "Rina Kartika",
        descId: "CS & Sales (pesanan, keberangkatan, leads)",
        descEn: "CS & Sales (bookings, departures, leads)",
        email: "cs@travellab.id",
        pass: "TravelLabDemo123!",
      },
      {
        label: "Dimas Pratama",
        descId: "Petugas Dokumen (antrean paspor & visa)",
        descEn: "Document Officer (passport & visa pipeline)",
        email: "dokumen@travellab.id",
        pass: "TravelLabDemo123!",
      },
    ],
  },
  {
    key: "admin",
    titleKey: "groupAdmin",
    icon: "admin",
    accounts: [
      {
        label: "H. Abdullah Rahman",
        descId: "Owner / Super Admin 1 (akses penuh)",
        descEn: "Owner / Super Admin 1 (full access)",
        email: "admin@travellab.id",
        pass: "TravelLabAdmin123!",
      },
      {
        label: "Hj. Fatimah Zahra",
        descId: "Co-Owner / Super Admin 2 (akses penuh)",
        descEn: "Co-Owner / Super Admin 2 (full access)",
        email: "admin2@travellab.id",
        pass: "TravelLabAdmin123!",
      },
    ],
  },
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

  const renderGroupIcon = (icon: "jamaah" | "agency" | "admin") => {
    if (icon === "jamaah") return <Users className="h-3.5 w-3.5 text-[#C8952A]" />;
    if (icon === "agency") return <Briefcase className="h-3.5 w-3.5 text-[#2E4A78]" />;
    return <Crown className="h-3.5 w-3.5 text-[#C8952A]" />;
  };

  return (
    <div className="grid w-full max-w-5xl items-start gap-6 lg:grid-cols-12">
      <div className="space-y-5 rounded-2xl border border-[#DDE3EF] bg-white p-6 shadow-sm sm:p-8 lg:col-span-5">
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
        <div
          data-testid="demo-accounts-panel"
          className="space-y-5 rounded-2xl border border-[#E8B44A]/50 bg-[#FDF8EF] p-6 lg:col-span-7"
        >
          <div>
            <div className="flex items-center gap-2 font-serif text-lg font-bold text-[#1D2D4A]">
              <Shield className="h-5 w-5 text-[#C8952A]" />
              <span>{t("demoAccounts")}</span>
            </div>
            <p className="mt-1 text-xs text-[#64748B]">{t("demoSubtitle")}</p>
          </div>

          <div className="space-y-4">
            {DEMO_GROUPS.map((group) => (
              <div key={group.key} className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#1D2D4A] uppercase">
                  {renderGroupIcon(group.icon)}
                  <span>{t(group.titleKey)}</span>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {group.accounts.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={loading}
                      onClick={() => void performLogin(acc.email, acc.pass)}
                      data-testid={`demo-login-${acc.email}`}
                      className="flex cursor-pointer flex-col justify-between gap-2 rounded-xl border border-[#DDE3EF] bg-white p-3.5 text-left transition-all hover:border-[#C8952A] hover:shadow-xs"
                    >
                      <div>
                        <div className="text-sm font-bold text-[#1D2D4A]">{acc.label}</div>
                        <div className="mt-0.5 text-[11px] text-[#64748B]">
                          {locale === "en" ? acc.descEn : acc.descId}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-[#F0F2F7] pt-2">
                        <span className="truncate font-mono text-[11px] text-[#2E4A78]">
                          {acc.email}
                        </span>
                        <span className="shrink-0 rounded-full bg-[#1D2D4A] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          {tNav("login")}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
