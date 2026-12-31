import { getRedis } from "@/server/redis";
import { FALLBACK_FX } from "@/lib/fx";
import {
  FxRateSchema,
  InvoiceSchema,
  PromoCodeSchema,
  SavingsEntrySchema,
  type FxRate,
  type Invoice,
  type PromoCode,
  type SavingsEntry,
} from "@/types/schemas";

const KEYS = {
  invoice: (id: string) => `tl:invoice:${id}`,
  invoicesBooking: (bookingId: string) => `tl:invoices:booking:${bookingId}`,
  invoicesDue: "tl:invoices:due",
  invoicesAll: "tl:invoices:all",
  invoiceXendit: (xenditId: string) => `tl:invoice:xendit:${xenditId}`,
  webhookProcessed: (eventKey: string) => `tl:webhook:processed:${eventKey}`,
  paymentConfirmed: (invoiceId: string) => `tl:payment:${invoiceId}:confirmed`,
  fxCurrent: "tl:fx:current",
  fxHistory: "tl:fx:history",
  promo: (code: string) => `tl:promo:${code.toUpperCase()}`,
  promosAll: "tl:promos:all",
  savingsUser: (userId: string) => `tl:savings:user:${userId}`,
};

export const paymentsRepo = {
  async saveInvoice(invoice: Invoice): Promise<Invoice> {
    const validated = InvoiceSchema.parse(invoice);
    const redis = getRedis();
    const dueMs = new Date(validated.dueAt).getTime();
    await redis.set(KEYS.invoice(validated.id), validated);
    await redis.zadd(KEYS.invoicesBooking(validated.bookingId), {
      member: validated.id,
      score: dueMs,
    });
    await redis.zadd(KEYS.invoicesAll, {
      member: validated.id,
      score: new Date(validated.createdAt).getTime(),
    });
    if (validated.xenditId) {
      await redis.set(KEYS.invoiceXendit(validated.xenditId), validated.id);
    }
    if (
      validated.status === "scheduled" ||
      validated.status === "pending" ||
      validated.status === "overdue"
    ) {
      await redis.zadd(KEYS.invoicesDue, { member: validated.id, score: dueMs });
    } else {
      await redis.zrem(KEYS.invoicesDue, validated.id);
    }
    return validated;
  },

  async findInvoiceById(id: string): Promise<Invoice | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.invoice(id));
    if (!raw) return null;
    const parsed = InvoiceSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async findInvoiceByXenditId(xenditId: string): Promise<Invoice | null> {
    const redis = getRedis();
    const id = await redis.get<string>(KEYS.invoiceXendit(xenditId));
    if (!id) return null;
    return this.findInvoiceById(id);
  },

  async listInvoicesByBooking(bookingId: string): Promise<Invoice[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.invoicesBooking(bookingId), 0, -1);
    const items = await Promise.all(ids.map((id) => this.findInvoiceById(id)));
    return items.filter((i): i is Invoice => i !== null);
  },

  async listAllInvoices(): Promise<Invoice[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.invoicesAll, 0, -1, { rev: true });
    const items = await Promise.all(ids.map((id) => this.findInvoiceById(id)));
    return items.filter((i): i is Invoice => i !== null);
  },

  async listDueInvoices(maxTimestampMs: number): Promise<Invoice[]> {
    const redis = getRedis();
    const ids = await redis.zrangeByScore(KEYS.invoicesDue, 0, maxTimestampMs);
    const items = await Promise.all(ids.map((id) => this.findInvoiceById(id)));
    return items.filter((i): i is Invoice => i !== null);
  },

  async markWebhookProcessed(eventKey: string): Promise<boolean> {
    const redis = getRedis();
    const res = await redis.set(KEYS.webhookProcessed(eventKey), "1", {
      nx: true,
      ex: 60 * 60 * 24 * 7, // 7 days
    });
    return res === "OK";
  },

  async acquirePaymentConfirmLock(invoiceId: string): Promise<boolean> {
    const redis = getRedis();
    const res = await redis.set(KEYS.paymentConfirmed(invoiceId), "1", {
      nx: true,
    });
    return res === "OK";
  },

  // Exchange Rate
  async getCurrentFx(): Promise<FxRate> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.fxCurrent);
    if (!raw) return FALLBACK_FX;
    const parsed = FxRateSchema.safeParse(raw);
    return parsed.success ? parsed.data : FALLBACK_FX;
  },

  async setFxRate(fx: FxRate): Promise<FxRate> {
    const validated = FxRateSchema.parse(fx);
    const redis = getRedis();
    await redis.set(KEYS.fxCurrent, validated);
    await redis.zadd(KEYS.fxHistory, {
      member: JSON.stringify(validated),
      score: new Date(validated.effectiveAt).getTime(),
    });
    return validated;
  },

  async listFxHistory(): Promise<FxRate[]> {
    const redis = getRedis();
    const items = await redis.zrange(KEYS.fxHistory, 0, 49, { rev: true });
    return items
      .map((raw) => {
        try {
          const parsed = FxRateSchema.safeParse(typeof raw === "string" ? JSON.parse(raw) : raw);
          return parsed.success ? parsed.data : null;
        } catch {
          return null;
        }
      })
      .filter((x): x is FxRate => x !== null);
  },

  // Promo codes
  async savePromo(promo: PromoCode): Promise<PromoCode> {
    const validated = PromoCodeSchema.parse({
      ...promo,
      code: promo.code.trim().toUpperCase(),
    });
    const redis = getRedis();
    await redis.set(KEYS.promo(validated.code), validated);
    await redis.sadd(KEYS.promosAll, validated.code);
    return validated;
  },

  async findPromo(code: string): Promise<PromoCode | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.promo(code.trim().toUpperCase()));
    if (!raw) return null;
    const parsed = PromoCodeSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async listPromos(): Promise<PromoCode[]> {
    const redis = getRedis();
    const codes = await redis.smembers(KEYS.promosAll);
    const items = await Promise.all(codes.map((c) => this.findPromo(c)));
    return items.filter((p): p is PromoCode => p !== null);
  },

  async deletePromo(code: string): Promise<void> {
    const upper = code.trim().toUpperCase();
    const redis = getRedis();
    await redis.del(KEYS.promo(upper));
    await redis.srem(KEYS.promosAll, upper);
  },

  // Umrah Savings Plan (Tabungan Umroh)
  async addSavingsEntry(entry: SavingsEntry): Promise<SavingsEntry> {
    const validated = SavingsEntrySchema.parse(entry);
    const redis = getRedis();
    await redis.zadd(KEYS.savingsUser(validated.userId), {
      member: JSON.stringify(validated),
      score: new Date(validated.createdAt).getTime(),
    });
    return validated;
  },

  async listSavingsByUser(userId: string): Promise<SavingsEntry[]> {
    const redis = getRedis();
    const rawList = await redis.zrange(KEYS.savingsUser(userId), 0, -1, { rev: true });
    return rawList
      .map((item) => {
        try {
          const parsed = SavingsEntrySchema.safeParse(
            typeof item === "string" ? JSON.parse(item) : item,
          );
          return parsed.success ? parsed.data : null;
        } catch {
          return null;
        }
      })
      .filter((x): x is SavingsEntry => x !== null);
  },
};
