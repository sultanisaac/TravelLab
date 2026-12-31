import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { opsRepo } from "@/server/repositories/ops.repo";
import { LeadStatusSelect } from "@/components/agency/ops-action-clients";
import { Badge } from "@/components/ui/badge";
import { formatWibDate } from "@/lib/dates";

export default async function AgencyLeadsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  if (!can(user, "update", "lead")) {
    return (
      <div data-testid="forbidden-403" className="p-8 font-bold text-[#C0392B]">
        403 Forbidden
      </div>
    );
  }

  const leads = await opsRepo.listLeads();

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Leads & Inquiries Pipeline" : "Pipeline Prospek & Konsultasi"}
      </h1>
      <div className="space-y-3">
        {leads.map((l) => (
          <div
            key={l.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DDE3EF] bg-white p-5"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#1D2D4A]">{l.name}</span>
                <Badge variant="goldPale">{l.source}</Badge>
              </div>
              <div className="text-xs text-[#64748B]">
                {l.phone} {l.email ? `· ${l.email}` : ""} · {formatWibDate(l.createdAt, locale)}
              </div>
              <p className="text-xs text-[#1A1A2E]">{l.message}</p>
            </div>
            <LeadStatusSelect leadId={l.id} current={l.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
