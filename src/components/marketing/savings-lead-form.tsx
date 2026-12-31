"use client";

import React, { useState } from "react";
import { CheckCircle2, PiggyBank, Send } from "lucide-react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/form-controls";

export function SavingsLeadForm() {
  const locale = useLocale();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [monthlyTarget, setMonthlyTarget] = useState("Rp 1.500.000");
  const [done, setDone] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "savings",
        name,
        email,
        phone,
        message: `Daftar Tabungan Umroh dengan target bulanan ${monthlyTarget}`,
      }),
    });
    setDone(true);
  };

  if (done) {
    return (
      <div className="space-y-3 rounded-2xl border border-[#1E8449]/30 bg-[#1E8449]/10 p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#1E8449]" />
        <h3 className="font-serif text-xl font-bold text-[#1D2D4A]">
          {locale === "en" ? "Savings Request Received" : "Pendaftaran Tabungan Diterima"}
        </h3>
        <p className="text-sm text-[#64748B]">
          {locale === "en"
            ? "Sign in to the Jamaah Portal to view your Umrah Savings ledger and start your monthly deposits."
            : "Silakan masuk ke Portal Jamaah untuk memantau buku tabungan Umroh Anda."}
        </p>
        <Button asChild variant="gold">
          <Link href="/portal/savings">
            {locale === "en" ? "Open Savings Ledger" : "Buka Buku Tabungan"}
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6"
    >
      <div className="flex items-center gap-2 font-serif text-xl font-bold text-[#1D2D4A]">
        <PiggyBank className="h-5 w-5 text-[#C8952A]" />
        <span>
          {locale === "en" ? "Open an Umrah Savings Plan" : "Buka Program Tabungan Umroh"}
        </span>
      </div>
      <div>
        <Label htmlFor="sav-name">{locale === "en" ? "Full Name" : "Nama Lengkap"}</Label>
        <Input id="sav-name" required value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="sav-phone">WhatsApp</Label>
          <Input id="sav-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="sav-email">Email</Label>
          <Input
            id="sav-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>
      <div>
        <Label htmlFor="sav-target">
          {locale === "en" ? "Preferred Monthly Savings Amount" : "Rencana Setoran Bulanan"}
        </Label>
        <Textarea
          id="sav-target"
          value={monthlyTarget}
          onChange={(e) => setMonthlyTarget(e.target.value)}
        />
      </div>
      <Button type="submit" variant="gold" className="w-full">
        <Send className="h-4 w-4" />
        <span>{locale === "en" ? "Start Umrah Savings" : "Daftar Tabungan Umroh"}</span>
      </Button>
    </form>
  );
}
