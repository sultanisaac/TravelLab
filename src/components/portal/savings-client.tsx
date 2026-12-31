"use client";

import React, { useState } from "react";
import { PlusCircle } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form-controls";
import { formatIdr } from "@/lib/money";
import { formatWibDate } from "@/lib/dates";
import type { SavingsEntry } from "@/types/schemas";

export function SavingsClient({ entries }: { entries: SavingsEntry[] }) {
  const locale = useLocale();
  const router = useRouter();
  const [amount, setAmount] = useState("1500000");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const balance = entries.reduce((sum, e) => {
    if (e.kind === "deposit") return sum + e.amountIdr;
    return sum - e.amountIdr;
  }, 0);

  const addDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch("/api/portal/savings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountIdr: Number(amount) || 500000,
          note: note || "Setoran Tabungan Umroh",
        }),
      });
      setNote("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#1D2D4A] p-6 text-white">
        <div>
          <div className="text-xs tracking-wider text-[#E8B44A] uppercase">
            {locale === "en" ? "Current Umrah Savings Balance" : "Saldo Tabungan Umroh"}
          </div>
          <div className="mt-1 font-serif text-3xl font-bold tabular-nums">
            {formatIdr(balance)}
          </div>
        </div>
      </div>

      <form
        onSubmit={addDeposit}
        className="grid items-end gap-3 rounded-2xl border border-[#DDE3EF] bg-white p-5 sm:grid-cols-3"
      >
        <div>
          <Label>{locale === "en" ? "Deposit Amount (IDR)" : "Nominal Setoran (IDR)"}</Label>
          <Input
            type="number"
            min={100000}
            step={50000}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div>
          <Label>{locale === "en" ? "Note" : "Catatan"}</Label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Setoran bulan ini"
          />
        </div>
        <Button type="submit" variant="gold" disabled={loading}>
          <PlusCircle className="h-4 w-4" />
          <span>{locale === "en" ? "Record Deposit" : "Tambah Setoran"}</span>
        </Button>
      </form>

      <div className="space-y-2 rounded-2xl border border-[#DDE3EF] bg-white p-5">
        {entries.map((entry) => (
          <div
            key={entry.id}
            className="flex items-center justify-between rounded-xl bg-[#F7F8FC] p-3 text-sm"
          >
            <div>
              <div className="font-semibold text-[#1D2D4A]">{entry.note}</div>
              <div className="text-xs text-[#64748B]">{formatWibDate(entry.createdAt, locale)}</div>
            </div>
            <div className="font-bold text-[#1E8449] tabular-nums">
              +{formatIdr(entry.amountIdr)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
