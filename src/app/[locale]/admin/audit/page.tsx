import React from "react";
import { setRequestLocale } from "next-intl/server";
import { opsRepo } from "@/server/repositories/ops.repo";
import { Badge } from "@/components/ui/badge";
import { formatWibDate } from "@/lib/dates";

export default async function AdminAuditPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const entries = await opsRepo.listAudit(100);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Security & Operations Audit Log" : "Log Audit Keamanan & Operasional"}
      </h1>
      <div className="overflow-x-auto rounded-2xl border border-[#DDE3EF] bg-white">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="bg-[#1D2D4A] text-white">
            <tr>
              <th className="p-3.5">Timestamp (WIB)</th>
              <th className="p-3.5">Actor</th>
              <th className="p-3.5">Action</th>
              <th className="p-3.5">Entity</th>
              <th className="p-3.5">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DDE3EF]">
            {entries.map((entry) => (
              <tr key={entry.id} className="hover:bg-[#F7F8FC]">
                <td className="p-3.5 whitespace-nowrap text-[#64748B]">
                  {formatWibDate(entry.timestamp, locale, true)}
                </td>
                <td className="p-3.5">
                  <span className="font-semibold text-[#1D2D4A]">{entry.actorName}</span>{" "}
                  <Badge variant="muted" className="text-[10px]">
                    {entry.actorRole}
                  </Badge>
                </td>
                <td className="p-3.5 font-mono font-semibold text-[#C8952A]">{entry.action}</td>
                <td className="p-3.5 font-mono">
                  {entry.entityType}:{entry.entityId}
                </td>
                <td className="p-3.5 text-[#64748B]">{entry.note || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
