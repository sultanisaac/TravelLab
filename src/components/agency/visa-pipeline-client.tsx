"use client";

import React, { useState } from "react";
import { Stamp } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import type { VisaStatus } from "@/types/schemas";

export interface VisaRow {
  jamaahId: string;
  jamaahName: string;
  departureId: string;
  bookingId: string;
  bookingCode: string;
  userId: string;
  status: VisaStatus;
  visaNumber?: string;
}

export function VisaPipelineClient({ rows }: { rows: VisaRow[] }) {
  const locale = useLocale();
  const router = useRouter();
  const [statuses, setStatuses] = useState<Record<string, VisaStatus>>({});
  const [numbers, setNumbers] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const saveVisa = async (row: VisaRow) => {
    const nextStatus = statuses[row.jamaahId] ?? row.status;
    setSavingId(row.jamaahId);
    try {
      await fetch("/api/agency/visa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jamaahId: row.jamaahId,
          departureId: row.departureId,
          bookingId: row.bookingId,
          userId: row.userId,
          status: nextStatus,
          visaNumber: numbers[row.jamaahId] || row.visaNumber || undefined,
        }),
      });
      router.refresh();
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div
          key={`${row.jamaahId}-${row.departureId}`}
          data-testid={`agency-visa-${row.jamaahId}`}
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DDE3EF] bg-white p-4"
        >
          <div>
            <div className="flex items-center gap-2">
              <Stamp className="h-4 w-4 text-[#C8952A]" />
              <span className="font-semibold text-[#1D2D4A]">{row.jamaahName}</span>
              <Badge variant={row.status === "issued" ? "success" : "goldPale"}>{row.status}</Badge>
            </div>
            <div className="text-xs text-[#64748B]">
              {row.bookingCode} · {row.departureId}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={statuses[row.jamaahId] ?? row.status}
              onChange={(e) =>
                setStatuses((s) => ({ ...s, [row.jamaahId]: e.target.value as VisaStatus }))
              }
              data-testid={`visa-select-${row.jamaahId}`}
              className="w-44"
            >
              <option value="waiting_documents">waiting_documents</option>
              <option value="ready_to_submit">ready_to_submit</option>
              <option value="submitted">submitted</option>
              <option value="issued">issued</option>
              <option value="rejected">rejected</option>
            </Select>
            <Input
              placeholder="Visa No. (e.g. KSA-2027-01)"
              value={numbers[row.jamaahId] ?? row.visaNumber ?? ""}
              onChange={(e) => setNumbers((n) => ({ ...n, [row.jamaahId]: e.target.value }))}
              className="w-44"
            />
            <Button
              type="button"
              variant="gold"
              size="sm"
              disabled={savingId === row.jamaahId}
              data-testid={`visa-save-${row.jamaahId}`}
              onClick={() => saveVisa(row)}
            >
              {locale === "en" ? "Save & Issue" : "Simpan"}
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
