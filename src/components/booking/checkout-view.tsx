"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  CalendarPlus,
  CreditCard,
  Download,
  RefreshCw,
  Upload,
  ArrowRight,
  Landmark,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { PriceDisplay } from "@/components/shared/price-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form-controls";
import { formatIdr, formatUsd } from "@/lib/money";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";
import type { Booking, BusinessSettings, Invoice } from "@/types/schemas";

export function CheckoutView({
  booking,
  invoices,
  settings,
  paidFlag,
  focusedInvoiceId,
}: {
  booking: Booking;
  invoices: Invoice[];
  settings: BusinessSettings;
  paidFlag: boolean;
  focusedInvoiceId?: string;
}) {
  const locale = useLocale();
  const t = useTranslations("checkout");
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [manualNote, setManualNote] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [manualSubmitted, setManualSubmitted] = useState(false);

  const focusedInvoice =
    (focusedInvoiceId ? invoices.find((i) => i.id === focusedInvoiceId) : null) ||
    invoices.find((i) => i.status === "pending" || i.status === "overdue") ||
    invoices.find((i) => i.status === "scheduled") ||
    invoices[0];

  const isSuccess = paidFlag && focusedInvoice && focusedInvoice.status === "paid";

  const handlePayXendit = async (invoiceId: string) => {
    setLoading(true);
    setStatusMessage("");
    try {
      const res = await fetch("/api/payments/create-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, locale }),
      });
      const data = (await res.json()) as { ok?: boolean; paymentUrl?: string; error?: string };
      if (!res.ok || !data.paymentUrl) {
        setStatusMessage(data.error || "Gagal membuat tagihan pembayaran.");
        setLoading(false);
        return;
      }
      window.location.assign(data.paymentUrl);
    } catch {
      setStatusMessage("Gagal menghubungkan ke gateway pembayaran.");
      setLoading(false);
    }
  };

  const handleCheckStatus = async (invoiceId: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/payments/check-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId }),
      });
      const data = (await res.json()) as { status?: string; updated?: boolean };
      setStatusMessage(
        locale === "en"
          ? `Latest payment status: ${data.status ?? "pending"}`
          : `Status pembayaran terbaru: ${data.status ?? "pending"}`,
      );
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleManualProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!focusedInvoice || !proofFile) return;
    setLoading(true);
    try {
      const buf = await proofFile.arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
      const res = await fetch("/api/payments/manual-proof", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: focusedInvoice.id,
          fileName: proofFile.name,
          mimeType: proofFile.type || "image/png",
          dataBase64: base64,
          note: manualNote,
        }),
      });
      if (res.ok) {
        setManualSubmitted(true);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
      {/* Animated Success Banner */}
      {isSuccess && focusedInvoice && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          data-testid="payment-success-banner"
          className="space-y-4 rounded-3xl border border-[#1E8449]/30 bg-white p-8 text-center shadow-md"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#1E8449]/15">
            <svg viewBox="0 0 52 52" className="h-10 w-10">
              <motion.path
                d="M14 27 L22 35 L38 18"
                fill="none"
                stroke="#1E8449"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.65, ease: "easeOut" }}
              />
            </svg>
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#1D2D4A]">
            {t("paymentSuccessTitle")}
          </h1>
          <p className="mx-auto max-w-xl text-sm text-[#64748B]">{t("paymentSuccessSubtitle")}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button asChild variant="gold">
              <Link href="/portal/documents">
                <span>{t("goToPortal")}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <a href={`/api/pdf/receipt/${focusedInvoice.id}?locale=${locale}`}>
                <Download className="h-4 w-4" />
                <span>{t("downloadReceipt")}</span>
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={`/api/ics/${booking.id}`}>
                <CalendarPlus className="h-4 w-4" />
                <span>{t("downloadCalendar")}</span>
              </a>
            </Button>
          </div>
        </motion.div>
      )}

      {/* Main Checkout Card */}
      <div className="grid items-start gap-6 lg:grid-cols-5">
        <div className="space-y-5 rounded-2xl border border-[#DDE3EF] bg-white p-6 lg:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-[#64748B]">{t("bookingCode")}</div>
              <div className="font-mono text-lg font-bold text-[#1D2D4A]">{booking.code}</div>
            </div>
            <Badge variant={booking.status === "paid_in_full" ? "success" : "gold"}>
              {booking.status}
            </Badge>
          </div>

          <div>
            <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
              {getLocalizedText(booking.packageTitle, locale)}
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              {formatWibDate(booking.departureDate, locale)} · {booking.totalSeats} pax
            </p>
          </div>

          {focusedInvoice && (
            <div className="space-y-3 rounded-xl border border-[#E8B44A]/50 bg-[#FDF8EF] p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#64748B]">
                <span>
                  {focusedInvoice.invoiceNumber} · {focusedInvoice.kind.toUpperCase()}
                  {focusedInvoice.installmentNumber
                    ? ` #${focusedInvoice.installmentNumber}/${focusedInvoice.totalInstallments}`
                    : ""}
                </span>
                <Badge variant={focusedInvoice.status === "paid" ? "success" : "warning"}>
                  {focusedInvoice.status}
                </Badge>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-[#1D2D4A]">{t("amountDue")} (IDR)</span>
                <span className="font-serif text-2xl font-bold text-[#1D2D4A] tabular-nums">
                  {formatIdr(focusedInvoice.amountIdr)}
                </span>
              </div>
              {focusedInvoice.baseCurrency === "USD" && (
                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <span>{formatUsd(focusedInvoice.baseAmount, { showCents: true })}</span>
                  <span>
                    {t("fxLocked")}: 1 USD = {formatIdr(focusedInvoice.fxRate)}
                  </span>
                </div>
              )}

              {focusedInvoice.status !== "paid" && (
                <div className="space-y-2.5 pt-2">
                  <Button
                    type="button"
                    variant="gold"
                    size="lg"
                    className="w-full"
                    disabled={loading}
                    data-testid="pay-xendit-btn"
                    onClick={() => handlePayXendit(focusedInvoice.id)}
                  >
                    <CreditCard className="h-4 w-4" />
                    <span>{loading ? "..." : t("payWithXendit")}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    disabled={loading}
                    onClick={() => handleCheckStatus(focusedInvoice.id)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{t("checkPaymentStatus")}</span>
                  </Button>
                </div>
              )}

              {focusedInvoice.status === "paid" && (
                <div className="pt-2">
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <a href={`/api/pdf/receipt/${focusedInvoice.id}?locale=${locale}`}>
                      <Download className="h-4 w-4" />
                      <span>{t("downloadReceipt")}</span>
                    </a>
                  </Button>
                </div>
              )}
            </div>
          )}

          {statusMessage && <p className="text-sm font-medium text-[#2E4A78]">{statusMessage}</p>}

          {/* Manual Bank Transfer Proof Upload */}
          {focusedInvoice && focusedInvoice.status !== "paid" && (
            <div className="space-y-4 border-t border-[#DDE3EF] pt-5">
              <div className="flex items-center gap-2 font-serif text-base font-bold text-[#1D2D4A]">
                <Landmark className="h-4 w-4 text-[#C8952A]" />
                <span>{t("uploadTransferProof")}</span>
              </div>
              <div className="grid gap-2 text-xs sm:grid-cols-2">
                {settings.bankAccounts.slice(0, 2).map((acc) => (
                  <div key={acc.accountNumber} className="rounded-lg bg-[#F7F8FC] p-3">
                    <div className="font-semibold text-[#1D2D4A]">{acc.bank}</div>
                    <div className="font-mono font-bold text-[#C8952A]">{acc.accountNumber}</div>
                    <div className="text-[#64748B]">{acc.accountHolder}</div>
                  </div>
                ))}
              </div>
              {manualSubmitted ? (
                <p className="text-sm text-[#1E8449]">
                  {locale === "en"
                    ? "Transfer proof uploaded! Our Finance team will verify it shortly."
                    : "Bukti transfer berhasil diunggah! Tim Keuangan kami akan segera memverifikasi."}
                </p>
              ) : (
                <form onSubmit={handleManualProof} className="space-y-3">
                  <div>
                    <Label htmlFor="proof-file">
                      {locale === "en"
                        ? "Transfer Slip (JPG/PNG/PDF)"
                        : "Bukti Transfer (JPG/PNG/PDF)"}
                    </Label>
                    <Input
                      id="proof-file"
                      type="file"
                      accept="image/*,application/pdf"
                      required
                      onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="proof-note">
                      {locale === "en" ? "Sender Name / Note" : "Nama Pengirim / Catatan"}
                    </Label>
                    <Input
                      id="proof-note"
                      value={manualNote}
                      onChange={(e) => setManualNote(e.target.value)}
                      placeholder="Transfer via BSI Mobile"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={loading || !proofFile}
                  >
                    <Upload className="h-4 w-4" />
                    <span>
                      {locale === "en" ? "Upload Transfer Proof" : "Unggah Bukti Transfer"}
                    </span>
                  </Button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Balance & Schedule Sidebar */}
        <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6 lg:col-span-2">
          <h3 className="font-serif text-lg font-bold text-[#1D2D4A]">
            {locale === "en" ? "Payment Schedule" : "Jadwal Pembayaran"}
          </h3>
          <div className="space-y-2 border-b border-[#DDE3EF] pb-4 text-sm">
            <div className="flex justify-between">
              <span className="text-[#64748B]">Total</span>
              <PriceDisplay
                amount={booking.totalBase}
                baseCurrency={booking.baseCurrency}
                className="text-sm text-[#1D2D4A]"
              />
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">{locale === "en" ? "Paid" : "Terbayar"}</span>
              <PriceDisplay
                amount={booking.paidBase}
                baseCurrency={booking.baseCurrency}
                className="text-sm text-[#1E8449]"
              />
            </div>
            <div className="flex justify-between font-bold">
              <span className="text-[#1D2D4A]">{locale === "en" ? "Remaining" : "Sisa"}</span>
              <PriceDisplay
                amount={Math.max(0, booking.totalBase - booking.paidBase)}
                baseCurrency={booking.baseCurrency}
                className="text-base text-[#C8952A]"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#1D2D4A]">
                    {inv.kind === "dp"
                      ? "DP"
                      : inv.kind === "full"
                        ? locale === "en"
                          ? "Full"
                          : "Lunas"
                        : `${locale === "en" ? "Inst." : "Cicilan"} #${inv.installmentNumber ?? ""}`}
                  </div>
                  <div className="text-[#64748B]">{formatWibDate(inv.dueAt, locale)}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-[#1D2D4A] tabular-nums">
                    {formatIdr(inv.amountIdr)}
                  </div>
                  <Badge
                    variant={
                      inv.status === "paid"
                        ? "success"
                        : inv.status === "overdue"
                          ? "danger"
                          : "muted"
                    }
                    className="mt-0.5 text-[10px]"
                  >
                    {inv.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
