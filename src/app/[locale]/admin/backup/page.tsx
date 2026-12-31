import React from "react";
import { setRequestLocale } from "next-intl/server";
import { opsRepo } from "@/server/repositories/ops.repo";
import { BackupTriggerButton } from "@/components/admin/admin-clients";
import { Badge } from "@/components/ui/badge";
import { formatWibDate } from "@/lib/dates";

export default async function AdminBackupPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const backups = await opsRepo.listBackups();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
            {locale === "en" ? "Sanitized Data Backups" : "Cadangan Data Terenkripsi"}
          </h1>
          <p className="text-sm text-[#64748B]">
            Password hashes & sessions are stripped; NIK/passport numbers stay AES-256-GCM
            encrypted.
          </p>
        </div>
        <BackupTriggerButton />
      </div>

      <div className="space-y-3">
        {backups.length === 0 ? (
          <div className="rounded-2xl border border-[#DDE3EF] bg-white p-8 text-center text-sm text-[#64748B]">
            No backups recorded yet. Click Backup Now to create one.
          </div>
        ) : (
          backups.map((b) => (
            <div
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE3EF] bg-white p-4 text-sm"
            >
              <div>
                <div className="font-mono font-bold text-[#1D2D4A]">{b.id}</div>
                <div className="text-xs text-[#64748B]">
                  {formatWibDate(b.createdAt, locale, true)} · {b.createdBy} · {b.keyCount} keys ·{" "}
                  {(b.sizeBytes / 1024).toFixed(1)} KB
                </div>
              </div>
              <Badge variant="goldPale">{b.storage}</Badge>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
