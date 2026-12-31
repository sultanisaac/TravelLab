import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  Image as PdfImage,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import QRCode from "qrcode";
import { formatWibDate } from "@/lib/dates";
import type { Booking, BusinessSettings, Departure, Jamaah, Package } from "@/types/schemas";

const styles = StyleSheet.create({
  page: {
    padding: 24,
    fontFamily: "Helvetica",
    backgroundColor: "#F7F8FC",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#1D2D4A",
    overflow: "hidden",
  },
  top: {
    backgroundColor: "#1D2D4A",
    padding: 16,
    color: "#FFFFFF",
  },
  brand: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#E8B44A",
  },
  body: {
    padding: 16,
    gap: 8,
  },
  name: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#1D2D4A",
  },
  row: {
    fontSize: 9,
    color: "#1A1A2E",
  },
  qrWrap: {
    marginTop: 10,
    alignItems: "center",
  },
});

export async function generateEidCardPdfBuffer(params: {
  jamaah: Jamaah;
  booking: Booking;
  departure: Departure;
  pkg: Package;
  settings: BusinessSettings;
}): Promise<Buffer> {
  const { jamaah, booking, departure, pkg, settings } = params;
  const qrPayload = JSON.stringify({
    code: booking.code,
    jamaahId: jamaah.id,
    name: jamaah.fullNamePassport,
    dep: departure.id,
  });
  const qrDataUrl = await QRCode.toDataURL(qrPayload, { width: 140, margin: 1 });

  const doc = (
    <Document>
      <Page size="A6" style={styles.page}>
        <View style={styles.card}>
          <View style={styles.top}>
            <Text style={styles.brand}>{settings.brandName} E-ID CARD</Text>
            <Text style={{ fontSize: 8, color: "#E2E8F0", marginTop: 2 }}>
              {booking.code} | PPIU {settings.ppiuNumber}
            </Text>
          </View>
          <View style={styles.body}>
            <Text style={styles.name}>{jamaah.fullNamePassport}</Text>
            <Text style={styles.row}>Package: {pkg.title.id}</Text>
            <Text style={styles.row}>
              Departure: {formatWibDate(departure.departureDate, "id")} (
              {departure.flightNumberOutbound})
            </Text>
            <Text style={styles.row}>Room: {jamaah.roomNumber || "TBA"}</Text>
            <Text style={styles.row}>
              Tour Leader: {departure.tourLeaderName || "Ustadz Hasan Basri"} (
              {departure.tourLeaderPhone || settings.phone})
            </Text>
            {pkg.hotels.slice(0, 2).map((h) => (
              <Text key={h.name} style={styles.row}>
                Hotel {h.city}: {h.name}
              </Text>
            ))}
            <Text style={styles.row}>Emergency: {settings.phone}</Text>
            <View style={styles.qrWrap}>
              <PdfImage src={qrDataUrl} style={{ width: 92, height: 92 }} />
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );

  return await renderToBuffer(doc);
}
