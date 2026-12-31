"use client";

import React, { useState } from "react";
import { CheckCircle2, Download, RefreshCw, RotateCcw } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatIdr } from "@/lib/money";
import { formatWibDate } from "@/lib/dates";
import type { Invoice } from "@/types/schemas";

export function AgencyPaymentsClient({ invoices }: { invoices: Invoice[] }) {
  const locale = useLocale();
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  const runAction = async (
    invoiceId: string,
    action: "approve_manual" | "record_refund" | "sync_xendit",
  ) => {
    setBusyId(invoiceId);
    try {
      await fetch("/api/agency/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, action, note: `Action ${action} from Finance Ledger` }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          type="button"
          variant="gold"
          size="sm"
          onClick={() => window.location.assign("/api/exports/payments")}
          data-testid="export-payments-btn"
        >
          <Download className="h-4 w-4" />
          <span>{locale === "en" ? "Export Excel (.xlsx)" : "Ekspor Excel (.xlsx)"}</span>
        </Button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#DDE3EF] bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-[#1D2D4A] text-xs text-white">
            <tr>
              <th className="p-3.5">Invoice</th>
              <th className="p-3.5">Booking</th>
              <th className="p-3.5">Kind</th>
              <th className="p-3.5">Amount (IDR)</th>
              <th className="p-3.5">Due</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DDE3EF]">
            {invoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-[#F7F8FC]">
                <td className="p-3.5 font-mono text-xs">{inv.invoiceNumber}</td>
                <td className="p-3.5 font-mono text-xs font-semibold text-[#1D2D4A]">
                  {inv.bookingCode}
                </td>
                <td className="p-3.5 text-xs uppercase">{inv.kind}</td>
                <td className="p-3.5 font-bold tabular-nums">{formatIdr(inv.amountIdr)}</td>
                <td className="p-3.5 text-xs text-[#64748B]">{formatWibDate(inv.dueAt, locale)}</td>
                <td className="p-3.5">
                  <Badge
                    variant={
                      inv.status === "paid"
                        ? "success"
                        : inv.status === "overdue"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {inv.status}
                  </Badge>
                </td>
                <td className="flex flex-wrap gap-1.5 p-3.5">
                  {inv.status !== "paid" && inv.status !== "refunded" && (
                    <>
                      <Button
                        type="button"
                        variant="success"
                        size="sm"
                        disabled={busyId === inv.id}
                        onClick={() => runAction(inv.id, "approve_manual")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Manual Paid
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === inv.id}
                        onClick={() => runAction(inv.id, "sync_xendit")}
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Sync
                      </Button>
                    </>
                  )}
                  {inv.status === "paid" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === inv.id}
                      onClick={() => runAction(inv.id, "record_refund")}
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Refund
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
