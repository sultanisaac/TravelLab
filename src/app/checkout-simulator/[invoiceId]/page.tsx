import React from "react";
import { notFound } from "next/navigation";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { SimulatorClient } from "./simulator-client";

export default async function CheckoutSimulatorPage({
  params,
}: {
  params: Promise<{ invoiceId: string }>;
}) {
  await ensureSeeded();
  const { invoiceId } = await params;
  const invoice = await paymentsRepo.findInvoiceById(invoiceId);
  if (!invoice) notFound();

  return (
    <SimulatorClient
      invoiceId={invoice.id}
      invoiceNumber={invoice.invoiceNumber}
      bookingCode={invoice.bookingCode}
      amountIdr={invoice.amountIdr}
      locale={invoice.locale || "id"}
    />
  );
}
