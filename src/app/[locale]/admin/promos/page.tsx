import React from "react";
import { setRequestLocale } from "next-intl/server";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { CreatePromoForm } from "@/components/admin/admin-clients";
import { Badge } from "@/components/ui/badge";
import { formatIdr } from "@/lib/money";

export default async function AdminPromosPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const promos = await paymentsRepo.listPromos();

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Promos & Referral Codes" : "Kode Promo & Referral Mitra"}
      </h1>
      <CreatePromoForm />
      <div className="grid gap-3 md:grid-cols-2">
        {promos.map((p) => (
          <div
            key={p.code}
            className="flex items-center justify-between rounded-xl border border-[#DDE3EF] bg-white p-4"
          >
            <div>
              <div className="font-mono font-bold text-[#1D2D4A]">{p.code}</div>
              <div className="text-xs text-[#64748B]">{p.description.id}</div>
              <div className="mt-1 text-xs text-[#C8952A]">
                {p.type === "percent" ? `${p.value}%` : formatIdr(p.value)} · Used: {p.usedCount}
              </div>
            </div>
            <Badge variant={p.active ? "success" : "muted"}>
              {p.active ? "Active" : "Inactive"}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}
