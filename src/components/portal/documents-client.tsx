"use client";

import React, { useState } from "react";
import { Upload, CheckCircle2, AlertCircle, Eye, FileText } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getLocalizedText } from "@/lib/utils";
import type { DocumentRecord, DocumentRequirement, Jamaah } from "@/types/schemas";

export function PortalDocumentsClient({
  bookingId,
  checklist,
  jamaahDocs,
}: {
  bookingId: string;
  checklist: DocumentRequirement[];
  jamaahDocs: Array<{ jamaah: Jamaah; docs: DocumentRecord[] }>;
}) {
  const locale = useLocale();
  const router = useRouter();
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");

  const handleUpload = async (jamaahId: string, type: DocumentRequirement["type"], file: File) => {
    const key = `${jamaahId}-${type}`;
    setUploadingKey(key);
    setFeedback("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("jamaahId", jamaahId);
      form.append("bookingId", bookingId);
      form.append("type", type);

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setFeedback(data.error || "Upload gagal.");
      } else {
        setFeedback(
          locale === "en" ? "Document uploaded successfully!" : "Dokumen berhasil diunggah!",
        );
        router.refresh();
      }
    } finally {
      setUploadingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="rounded-xl border border-[#1E8449]/30 bg-[#1E8449]/10 px-4 py-3 text-sm text-[#1E8449]">
          {feedback}
        </div>
      )}

      {jamaahDocs.map(({ jamaah, docs }) => {
        const approvedCount = checklist.filter((req) =>
          docs.some((d) => d.type === req.type && d.status === "approved"),
        ).length;
        const pct = Math.round((approvedCount / Math.max(1, checklist.length)) * 100);

        return (
          <section
            key={jamaah.id}
            className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDE3EF] pb-3">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
                  {jamaah.fullNamePassport}
                </h2>
                <div className="text-xs text-[#64748B]">
                  {locale === "en" ? "Passport Handover:" : "Penyerahan Paspor Fisik:"}{" "}
                  <span className="font-semibold text-[#1D2D4A]">
                    {jamaah.passportHandoverStatus}
                  </span>
                </div>
              </div>
              <Badge variant={pct === 100 ? "success" : "goldPale"}>
                {approvedCount}/{checklist.length} ({pct}%)
              </Badge>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {checklist.map((req) => {
                const existing = docs.find((d) => d.type === req.type);
                const status = existing?.status ?? "missing";
                const key = `${jamaah.id}-${req.type}`;
                const isUploading = uploadingKey === key;

                return (
                  <div
                    key={req.type}
                    data-testid={`doc-card-${jamaah.id}-${req.type}`}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] p-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#1D2D4A]">
                          <FileText className="h-4 w-4 text-[#C8952A]" />
                          <span>{getLocalizedText(req.label, locale)}</span>
                        </div>
                        <Badge
                          variant={
                            status === "approved"
                              ? "success"
                              : status === "rejected"
                                ? "danger"
                                : status === "uploaded" || status === "in_review"
                                  ? "warning"
                                  : "muted"
                          }
                          data-testid={`doc-status-${jamaah.id}-${req.type}`}
                        >
                          {status}
                        </Badge>
                      </div>
                      {req.notes && (
                        <p className="text-xs text-[#64748B]">
                          {getLocalizedText(req.notes, locale)}
                        </p>
                      )}
                      {status === "rejected" && existing?.rejectionReason && (
                        <div className="flex items-start gap-1.5 rounded-lg bg-[#C0392B]/10 p-2.5 text-xs text-[#C0392B]">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{existing.rejectionReason}</span>
                        </div>
                      )}
                      {status === "approved" && (
                        <div className="flex items-center gap-1 text-xs text-[#1E8449]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            {locale === "en" ? "Verified by" : "Disetujui oleh"}{" "}
                            {existing?.reviewerName || "Staff"}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DDE3EF] pt-2">
                      {existing && (
                        <Button asChild variant="outline" size="sm">
                          <a
                            href={`/api/files/${existing.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{locale === "en" ? "Preview" : "Lihat"}</span>
                          </a>
                        </Button>
                      )}

                      {status !== "approved" && (
                        <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1D2D4A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#253A5E]">
                          <Upload className="h-3.5 w-3.5 text-[#E8B44A]" />
                          <span>
                            {isUploading
                              ? "..."
                              : existing
                                ? locale === "en"
                                  ? "Re-upload"
                                  : "Unggah Ulang"
                                : locale === "en"
                                  ? "Upload File"
                                  : "Unggah Berkas"}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,application/pdf"
                            className="hidden"
                            data-testid={`doc-input-${jamaah.id}-${req.type}`}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) void handleUpload(jamaah.id, req.type, file);
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
