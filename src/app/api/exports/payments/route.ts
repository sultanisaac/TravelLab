import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getSessionUser } from "@/server/auth/session-read";
import { can } from "@/server/auth/permissions";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";

export async function GET() {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user, "export", "payment")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const invoices = await paymentsRepo.listAllInvoices();
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Payment Ledger");
  sheet.columns = [
    { header: "Invoice Number", key: "num", width: 20 },
    { header: "Booking Code", key: "code", width: 20 },
    { header: "Kind", key: "kind", width: 14 },
    { header: "Base Currency", key: "curr", width: 14 },
    { header: "Base Amount", key: "base", width: 16 },
    { header: "Amount IDR", key: "idr", width: 18 },
    { header: "Locked FX", key: "fx", width: 12 },
    { header: "Status", key: "status", width: 18 },
    { header: "Due At", key: "due", width: 22 },
    { header: "Paid At", key: "paid", width: 22 },
  ];

  for (const inv of invoices) {
    sheet.addRow({
      num: inv.invoiceNumber,
      code: inv.bookingCode,
      kind: inv.kind,
      curr: inv.baseCurrency,
      base: inv.baseAmount,
      idr: inv.amountIdr,
      fx: inv.fxRate,
      status: inv.status,
      due: inv.dueAt,
      paid: inv.paidAt || "",
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="TravelLab-Payment-Ledger.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
