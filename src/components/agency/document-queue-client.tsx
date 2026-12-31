"use client";

import React, { useState } from "react";
import { CheckCircle2, XCircle, Eye, Download } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import type { DocumentRecord } from "@/types/schemas";

export interface DocQueueRow {
  doc: Omit<DocumentRecord, "localDataBase64">;
  jamaahName: string;
  bookingCode: string;
  departureId: string;
  passportExpiry?: string;
}

export function DocumentQueueClient({
  rows,
  departureIds,
}: {
  rows: DocQueueRow[];
  departureIds: string[];
}) {
  const locale = useLocale();
  const router = useRouter();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const review = async (docId: string, decision: "approved" | "rejected") => {
    setLoadingId(docId);
    try {
      await fetch("/api/agency/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docId,
          decision,
          reason: reasons[docId] || "Dokumen buram atau tidak sesuai persyaratan",
        }),
      });
      router.refresh();
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Bulk ZIP download per departure */}
      {departureIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#DDE3EF] bg-white p-4">
          <span className="text-xs font-semibold text-[#1D2D4A]">
            {locale === "en"
              ? "Bulk Download ZIP per Departure:"
              : "Unduh Massal ZIP per Keberangkatan:"}
          </span>
          {departureIds.slice(0, 4).map((depId) => (
            <Button
              key={depId}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.location.assign(`/api/exports/documents-zip/${depId}`)}
            >
              <Download className="h-3.5 w-3.5" /> {depId}
            </Button>
          ))}
        </div>
      )}

      <div className="space-y-4">
        {rows.map(({ doc, jamaahName, bookingCode, passportExpiry }) => (
          <div
            key={doc.id}
            data-testid={`agency-doc-${doc.id}`}
            className="space-y-3 rounded-2xl border border-[#DDE3EF] bg-white p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-serif text-lg font-bold text-[#1D2D4A]">{jamaahName}</span>
                  <Badge variant="goldPale">{doc.type}</Badge>
                  <Badge
                    variant={
                      doc.status === "approved"
                        ? "success"
                        : doc.status === "rejected"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {doc.status}
                  </Badge>
                </div>
                <div className="text-xs text-[#64748B]">
                  {bookingCode} · {doc.fileName}
                  {passportExpiry ? ` · Passport Exp: ${passportExpiry}` : ""}
                </div>
              </div>
              <Button asChild variant="outline" size="sm">
                <a href={`/api/files/${doc.id}`} target="_blank" rel="noopener noreferrer">
                  <Eye className="h-3.5 w-3.5" /> {locale === "en" ? "Preview" : "Lihat Berkas"}
                </a>
              </Button>
            </div>

            {doc.status !== "approved" && (
              <div className="flex flex-wrap items-center gap-2 border-t border-[#F0F2F7] pt-2">
                <Input
                  placeholder={
                    locale === "en"
                      ? "Rejection reason (if rejecting)"
                      : "Alasan penolakan (jika ditolak)"
                  }
                  value={reasons[doc.id] || ""}
                  onChange={(e) => setReasons((r) => ({ ...r, [doc.id]: e.target.value }))}
                  data-testid={`reject-reason-${doc.id}`}
                  className="max-w-sm"
                />
                <Button
                  type="button"
                  variant="success"
                  size="sm"
                  disabled={loadingId === doc.id}
                  data-testid={`approve-doc-${doc.id}`}
                  onClick={() => review(doc.id, "approved")}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{locale === "en" ? "Approve" : "Setujui"}</span>
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={loadingId === doc.id}
                  data-testid={`reject-doc-${doc.id}`}
                  onClick={() => review(doc.id, "rejected")}
                >
                  <XCircle className="h-4 w-4" />
                  <span>{locale === "en" ? "Reject" : "Tolak"}</span>
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
