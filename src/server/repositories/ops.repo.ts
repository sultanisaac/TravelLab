import { getRedis } from "@/server/redis";
import {
  AnnouncementSchema,
  ArticleSchema,
  AuditLogEntrySchema,
  BackupMetaSchema,
  BusinessSettingsSchema,
  DoaItemSchema,
  FaqItemSchema,
  LeadSchema,
  ManasikSessionSchema,
  ReviewSchema,
  type Announcement,
  type Article,
  type AuditLogEntry,
  type BackupMeta,
  type BusinessSettings,
  type DoaItem,
  type FaqItem,
  type Lead,
  type ManasikSession,
  type Review,
} from "@/types/schemas";

const KEYS = {
  lead: (id: string) => `tl:lead:${id}`,
  leadsAll: "tl:leads:all",
  manasik: (id: string) => `tl:manasik:${id}`,
  manasikAll: "tl:manasik:all",
  announcement: (id: string) => `tl:announcement:${id}`,
  announcementsDep: (depId: string) => `tl:announcements:departure:${depId}`,
  review: (id: string) => `tl:review:${id}`,
  reviewsAll: "tl:reviews:all",
  audit: "tl:audit",
  settings: "tl:settings",
  cms: (key: string) => `tl:cms:${key}`,
  backup: (id: string) => `tl:backup:${id}`,
  backupsAll: "tl:backups:all",
  funnel: "tl:analytics:funnel",
};

export const DEFAULT_SETTINGS: BusinessSettings = {
  brandName: "TravelLab",
  legalName: "PT TravelLab Wisata Nusantara",
  ppiuNumber: "U.241/2023",
  pihkNumber: "HK.089/2024",
  siskopatuhUrl: "https://simpu.kemenag.go.id",
  memberships: ["IATA", "ASITA", "AMPHURI"],
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6281234567890",
  email: "salam@travellab.id",
  phone: "+62 21 5550 8899",
  officeAddress: {
    id: "Menara TravelLab Lt. 5, Jl. HR. Rasuna Said Kav. B-12, Kuningan, Jakarta Selatan 12920",
    en: "TravelLab Tower 5th Floor, Jl. HR. Rasuna Said Kav. B-12, Kuningan, South Jakarta 12920",
  },
  officeHours: {
    id: "Senin - Sabtu, 08.30 - 17.30 WIB",
    en: "Monday - Saturday, 08:30 - 17:30 WIB",
  },
  mapsEmbedUrl: "https://maps.google.com/?q=Kuningan+Jakarta+Selatan",
  bankAccounts: [
    {
      bank: "Bank Syariah Indonesia (BSI)",
      accountNumber: "7123 4567 8901",
      accountHolder: "PT TravelLab Wisata Nusantara",
    },
    {
      bank: "Bank Central Asia (BCA)",
      accountNumber: "542 088 9911",
      accountHolder: "PT TravelLab Wisata Nusantara",
    },
    {
      bank: "Bank Mandiri",
      accountNumber: "124 000 8899 771",
      accountHolder: "PT TravelLab Wisata Nusantara",
    },
  ],
  holdDurationMinutes: 15,
  defaultFullPaymentDays: 45,
  defaultDocumentDays: 60,
  almostFullThreshold: 10,
  overdueGraceDays: 7,
  documentRetentionMonths: 12,
  announcementBar: {
    id: "Promo Early Bird Umroh 2027: Gunakan kode UMROH2027 untuk potongan Rp 1.000.000",
    en: "Early Bird Umrah 2027 Promo: Use code UMROH2027 for Rp 1,000,000 off",
  },
  announcementBarActive: true,
  emergencyContacts: [
    {
      label: { id: "Hotline 24 Jam TravelLab", en: "TravelLab 24/7 Hotline" },
      phone: "+62 812 3456 7890",
    },
    {
      label: { id: "KJRI Jeddah (Saudi Arabia)", en: "Indonesian Consulate (KJRI) Jeddah" },
      phone: "+966 12 667 6020",
    },
    {
      label: { id: "KBRI Riyadh (Saudi Arabia)", en: "Indonesian Embassy (KBRI) Riyadh" },
      phone: "+966 11 488 2800",
    },
  ],
};

export const opsRepo = {
  // Leads
  async saveLead(lead: Lead): Promise<Lead> {
    const validated = LeadSchema.parse(lead);
    const redis = getRedis();
    await redis.set(KEYS.lead(validated.id), validated);
    await redis.zadd(KEYS.leadsAll, {
      member: validated.id,
      score: new Date(validated.createdAt).getTime(),
    });
    return validated;
  },

  async findLeadById(id: string): Promise<Lead | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.lead(id));
    if (!raw) return null;
    const parsed = LeadSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async listLeads(): Promise<Lead[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.leadsAll, 0, -1, { rev: true });
    const items = await Promise.all(ids.map((id) => this.findLeadById(id)));
    return items.filter((l): l is Lead => l !== null);
  },

  // Manasik
  async saveManasik(session: ManasikSession): Promise<ManasikSession> {
    const validated = ManasikSessionSchema.parse(session);
    const redis = getRedis();
    await redis.set(KEYS.manasik(validated.id), validated);
    await redis.zadd(KEYS.manasikAll, {
      member: validated.id,
      score: new Date(validated.scheduledAt).getTime(),
    });
    return validated;
  },

  async findManasikById(id: string): Promise<ManasikSession | null> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.manasik(id));
    if (!raw) return null;
    const parsed = ManasikSessionSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async listManasik(): Promise<ManasikSession[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.manasikAll, 0, -1);
    const items = await Promise.all(ids.map((id) => this.findManasikById(id)));
    return items.filter((m): m is ManasikSession => m !== null);
  },

  // Announcements
  async saveAnnouncement(item: Announcement): Promise<Announcement> {
    const validated = AnnouncementSchema.parse(item);
    const redis = getRedis();
    await redis.set(KEYS.announcement(validated.id), validated);
    await redis.zadd(KEYS.announcementsDep(validated.departureId), {
      member: validated.id,
      score: new Date(validated.createdAt).getTime(),
    });
    return validated;
  },

  async listAnnouncementsByDeparture(departureId: string): Promise<Announcement[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.announcementsDep(departureId), 0, -1, { rev: true });
    const items = await Promise.all(
      ids.map(async (id) => {
        const raw = await redis.get<unknown>(KEYS.announcement(id));
        const parsed = AnnouncementSchema.safeParse(raw);
        return parsed.success ? parsed.data : null;
      }),
    );
    return items.filter((a): a is Announcement => a !== null);
  },

  // Reviews
  async saveReview(review: Review): Promise<Review> {
    const validated = ReviewSchema.parse(review);
    const redis = getRedis();
    await redis.set(KEYS.review(validated.id), validated);
    await redis.zadd(KEYS.reviewsAll, {
      member: validated.id,
      score: new Date(validated.createdAt).getTime(),
    });
    return validated;
  },

  async listReviews(options?: { approvedOnly?: boolean; packageSlug?: string }): Promise<Review[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.reviewsAll, 0, -1, { rev: true });
    const items = await Promise.all(
      ids.map(async (id) => {
        const raw = await redis.get<unknown>(KEYS.review(id));
        const parsed = ReviewSchema.safeParse(raw);
        return parsed.success ? parsed.data : null;
      }),
    );
    return items.filter((r): r is Review => {
      if (!r) return false;
      if (options?.approvedOnly && !r.approved) return false;
      if (options?.packageSlug && r.packageSlug !== options.packageSlug) return false;
      return true;
    });
  },

  // Audit Log
  async appendAudit(entry: AuditLogEntry): Promise<AuditLogEntry> {
    const validated = AuditLogEntrySchema.parse(entry);
    const redis = getRedis();
    await redis.zadd(KEYS.audit, {
      member: JSON.stringify(validated),
      score: new Date(validated.timestamp).getTime(),
    });
    return validated;
  },

  async listAudit(limit = 100): Promise<AuditLogEntry[]> {
    const redis = getRedis();
    const items = await redis.zrange(KEYS.audit, 0, limit - 1, { rev: true });
    return items
      .map((raw) => {
        try {
          const parsed = AuditLogEntrySchema.safeParse(
            typeof raw === "string" ? JSON.parse(raw) : raw,
          );
          return parsed.success ? parsed.data : null;
        } catch {
          return null;
        }
      })
      .filter((x): x is AuditLogEntry => x !== null);
  },

  // Settings
  async getSettings(): Promise<BusinessSettings> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = BusinessSettingsSchema.safeParse(raw);
    return parsed.success ? parsed.data : DEFAULT_SETTINGS;
  },

  async saveSettings(settings: BusinessSettings): Promise<BusinessSettings> {
    const validated = BusinessSettingsSchema.parse(settings);
    const redis = getRedis();
    await redis.set(KEYS.settings, validated);
    return validated;
  },

  // CMS content blocks
  async getArticles(): Promise<Article[]> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.cms("articles"));
    if (!Array.isArray(raw)) return [];
    return raw
      .map((a) => ArticleSchema.safeParse(a))
      .filter((p) => p.success)
      .map((p) => p.data);
  },

  async saveArticles(articles: Article[]): Promise<Article[]> {
    const validated = articles.map((a) => ArticleSchema.parse(a));
    await getRedis().set(KEYS.cms("articles"), validated);
    return validated;
  },

  async getFaqs(): Promise<FaqItem[]> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.cms("faqs"));
    if (!Array.isArray(raw)) return [];
    return raw
      .map((f) => FaqItemSchema.safeParse(f))
      .filter((p) => p.success)
      .map((p) => p.data)
      .sort((a, b) => a.order - b.order);
  },

  async saveFaqs(faqs: FaqItem[]): Promise<FaqItem[]> {
    const validated = faqs.map((f) => FaqItemSchema.parse(f));
    await getRedis().set(KEYS.cms("faqs"), validated);
    return validated;
  },

  async getDoaList(): Promise<DoaItem[]> {
    const redis = getRedis();
    const raw = await redis.get<unknown>(KEYS.cms("doa"));
    if (!Array.isArray(raw)) return [];
    return raw
      .map((d) => DoaItemSchema.safeParse(d))
      .filter((p) => p.success)
      .map((p) => p.data)
      .sort((a, b) => a.stepOrder - b.stepOrder);
  },

  async saveDoaList(items: DoaItem[]): Promise<DoaItem[]> {
    const validated = items.map((d) => DoaItemSchema.parse(d));
    await getRedis().set(KEYS.cms("doa"), validated);
    return validated;
  },

  async getCmsBlock<T = Record<string, unknown>>(key: string): Promise<T | null> {
    return getRedis().get<T>(KEYS.cms(key));
  },

  async saveCmsBlock(key: string, value: unknown): Promise<void> {
    await getRedis().set(KEYS.cms(key), value);
  },

  // Backups
  async saveBackupMeta(meta: BackupMeta): Promise<BackupMeta> {
    const validated = BackupMetaSchema.parse(meta);
    const redis = getRedis();
    await redis.set(KEYS.backup(validated.id), validated);
    await redis.zadd(KEYS.backupsAll, {
      member: validated.id,
      score: new Date(validated.createdAt).getTime(),
    });
    return validated;
  },

  async listBackups(): Promise<BackupMeta[]> {
    const redis = getRedis();
    const ids = await redis.zrange(KEYS.backupsAll, 0, 29, { rev: true });
    const items = await Promise.all(
      ids.map(async (id) => {
        const raw = await redis.get<unknown>(KEYS.backup(id));
        const parsed = BackupMetaSchema.safeParse(raw);
        return parsed.success ? parsed.data : null;
      }),
    );
    return items.filter((b): b is BackupMeta => b !== null);
  },

  // Analytics funnel counters
  async incrFunnel(stage: "view" | "compare" | "hold" | "dp" | "paid_in_full"): Promise<void> {
    await getRedis().hincrby(KEYS.funnel, stage, 1);
  },

  async getFunnel(): Promise<Record<string, number>> {
    const raw = await getRedis().hgetall<Record<string, number>>(KEYS.funnel);
    return {
      view: Number(raw?.view ?? 420),
      compare: Number(raw?.compare ?? 145),
      hold: Number(raw?.hold ?? 58),
      dp: Number(raw?.dp ?? 34),
      paid_in_full: Number(raw?.paid_in_full ?? 18),
    };
  },
};
