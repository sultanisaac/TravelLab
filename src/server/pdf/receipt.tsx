import React from "react";
import { Document, Page, Text, View, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { formatIdr, formatUsd } from "@/lib/money";
import { formatWibDate } from "@/lib/dates";
import { getLocalizedText } from "@/lib/utils";
import type { Booking, BusinessSettings, Invoice, Jamaah, Locale } from "@/types/schemas";

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1A1A2E",
  },
  header: {
    backgroundColor: "#1D2D4A",
    color: "#FFFFFF",
    padding: 18,
    borderRadius: 8,
    marginBottom: 18,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  brand: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#E8B44A",
  },
  sub: {
    fontSize: 8,
    color: "#E2E8F0",
    marginTop: 4,
  },
  section: {
    marginBottom: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#DDE3EF",
    borderRadius: 6,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#1D2D4A",
    marginBottom: 6,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  label: {
    color: "#64748B",
  },
  value: {
    fontWeight: "bold",
    color: "#1D2D4A",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#DDE3EF",
    paddingTop: 6,
    marginTop: 6,
    fontSize: 12,
    fontWeight: "bold",
  },
  footer: {
    marginTop: 20,
    fontSize: 8,
    color: "#64748B",
    textAlign: "center",
  },
});

export async function generateReceiptPdfBuffer(params: {
  invoice: Invoice;
  booking: Booking;
  jamaahList: Jamaah[];
  settings: BusinessSettings;
  locale: Locale;
}): Promise<Buffer> {
  const { invoice, booking, jamaahList, settings, locale } = params;
  const isEn = locale === "en";
  const remainingBase = Math.max(0, booking.totalBase - booking.paidBase);

  const formatBase = (amt: number) =>
    booking.baseCurrency === "USD" ? formatUsd(amt, { showCents: true }) : formatIdr(amt);

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>{settings.brandName}</Text>
            <Text style={styles.sub}>{settings.legalName}</Text>
            <Text style={styles.sub}>
              PPIU {settings.ppiuNumber} | PIHK {settings.pihkNumber}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontSize: 13, fontWeight: "bold", color: "#FFFFFF" }}>
              {isEn ? "OFFICIAL PAYMENT RECEIPT" : "KUITANSI PEMBAYARAN RESMI"}
            </Text>
            <Text style={styles.sub}>{invoice.invoiceNumber}</Text>
            <Text style={styles.sub}>
              {invoice.paidAt
                ? formatWibDate(invoice.paidAt, locale, true)
                : formatWibDate(invoice.createdAt, locale, true)}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {isEn ? "Booking Information" : "Informasi Pesanan"}
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>{isEn ? "Booking Code" : "Kode Booking"}</Text>
            <Text style={styles.value}>{booking.code}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{isEn ? "Package" : "Paket"}</Text>
            <Text style={styles.value}>{getLocalizedText(booking.packageTitle, locale)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{isEn ? "Departure Date" : "Tanggal Berangkat"}</Text>
            <Text style={styles.value}>{formatWibDate(booking.departureDate, locale)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{isEn ? "Pilgrims" : "Daftar Jamaah"}</Text>
            <Text style={styles.value}>
              {jamaahList.map((j) => j.fullNamePassport).join(", ") || `${booking.totalSeats} pax`}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isEn ? "Payment Details" : "Rincian Pembayaran"}</Text>
          <View style={styles.row}>
            <Text style={styles.label}>{isEn ? "Payment Type" : "Jenis Tagihan"}</Text>
            <Text style={styles.value}>
              {invoice.kind.toUpperCase()}
              {invoice.installmentNumber
                ? ` #${invoice.installmentNumber}/${invoice.totalInstallments}`
                : ""}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{isEn ? "Payment Method" : "Metode Pembayaran"}</Text>
            <Text style={styles.value}>
              {[invoice.paymentMethod, invoice.paymentChannel].filter(Boolean).join(" - ") ||
                "Xendit"}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>
              {isEn
                ? `Base Currency Amount (${invoice.baseCurrency})`
                : `Nilai Mata Uang Dasar (${invoice.baseCurrency})`}
            </Text>
            <Text style={styles.value}>{formatBase(invoice.baseAmount)}</Text>
          </View>
          {invoice.baseCurrency === "USD" && (
            <View style={styles.row}>
              <Text style={styles.label}>{isEn ? "Locked Exchange Rate" : "Kurs Terkunci"}</Text>
              <Text style={styles.value}>
                1 USD = {formatIdr(invoice.fxRate)} ({invoice.fxRateDate.slice(0, 10)})
              </Text>
            </View>
          )}
          <View style={styles.totalRow}>
            <Text>{isEn ? "Total Paid (IDR)" : "Total Dibayar (IDR)"}</Text>
            <Text style={{ color: "#1E8449" }}>{formatIdr(invoice.amountIdr)}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {isEn ? "Booking Balance Summary" : "Ringkasan Saldo Pesanan"}
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>{isEn ? "Total Package Price" : "Total Harga Paket"}</Text>
            <Text style={styles.value}>{formatBase(booking.totalBase)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{isEn ? "Total Paid to Date" : "Total Telah Dibayar"}</Text>
            <Text style={styles.value}>{formatBase(booking.paidBase)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{isEn ? "Remaining Balance" : "Sisa Tagihan"}</Text>
            <Text style={styles.value}>{formatBase(remainingBase)}</Text>
          </View>
        </View>

        <Text style={styles.footer}>
          {settings.legalName} | {settings.phone} | {settings.email}
        </Text>
      </Page>
    </Document>
  );

  return await renderToBuffer(doc);
}
