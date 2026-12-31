import { z } from "zod";

export const BilingualTextSchema = z.object({
  id: z.string(),
  en: z.string(),
});
export type BilingualText = z.infer<typeof BilingualTextSchema>;

export const CurrencySchema = z.enum(["IDR", "USD"]);
export type Currency = z.infer<typeof CurrencySchema>;

export const LocaleSchema = z.enum(["id", "en"]);
export type Locale = z.infer<typeof LocaleSchema>;

export const PackageCategorySchema = z.enum(["umrah", "hajj", "halal-tour"]);
export type PackageCategory = z.infer<typeof PackageCategorySchema>;

export const RoomTypeSchema = z.enum(["quad", "triple", "double", "single"]);
export type RoomType = z.infer<typeof RoomTypeSchema>;

export const RoleSchema = z.enum(["jamaah", "cs", "documents", "finance", "tour_leader", "admin"]);
export type Role = z.infer<typeof RoleSchema>;

export const HotelSchema = z.object({
  city: z.string(),
  name: z.string(),
  stars: z.number().int().min(1).max(5),
  distanceMeters: z.number().int().min(0).optional(),
  distanceLandmark: BilingualTextSchema.optional(),
  nights: z.number().int().min(1),
  imageUrl: z.string().optional(),
});
export type Hotel = z.infer<typeof HotelSchema>;

export const AirlineSchema = z.object({
  name: z.string(),
  code: z.string(),
  isDirect: z.boolean(),
  departureAirport: z.string(),
  baggageKg: z.number().int().min(0),
});
export type Airline = z.infer<typeof AirlineSchema>;

export const ItineraryDaySchema = z.object({
  day: z.number().int().min(1),
  city: z.string(),
  isSaudiDay: z.boolean().default(false),
  title: BilingualTextSchema,
  description: BilingualTextSchema,
  meals: z.array(z.enum(["breakfast", "lunch", "dinner"])).default([]),
});
export type ItineraryDay = z.infer<typeof ItineraryDaySchema>;

export const DocumentTypeSchema = z.enum([
  "passport",
  "photo",
  "ktp",
  "kk",
  "vaccine",
  "buku_nikah",
  "akta_lahir",
  "health_cert",
  "bank_statement",
  "employment_letter",
  "other",
]);
export type DocumentType = z.infer<typeof DocumentTypeSchema>;

export const DocumentRequirementSchema = z.object({
  type: DocumentTypeSchema,
  label: BilingualTextSchema,
  required: z.boolean().default(true),
  notes: BilingualTextSchema.optional(),
});
export type DocumentRequirement = z.infer<typeof DocumentRequirementSchema>;

export const CancellationTierSchema = z.object({
  daysBeforeMin: z.number().int().min(0),
  daysBeforeMax: z.number().int().min(0).optional(),
  refundPercent: z.number().min(0).max(100),
  adminFeeBase: z.number().int().min(0).default(0),
  forfeitDp: z.boolean().default(false),
  description: BilingualTextSchema,
});
export type CancellationTier = z.infer<typeof CancellationTierSchema>;

export const PackagePricingSchema = z.object({
  quad: z.number().int().min(0),
  triple: z.number().int().min(0),
  double: z.number().int().min(0),
  single: z.number().int().min(0).optional(),
  childWithBed: z.number().int().min(0),
  childNoBed: z.number().int().min(0),
  infant: z.number().int().min(0),
});
export type PackagePricing = z.infer<typeof PackagePricingSchema>;

export const DpRuleSchema = z.object({
  mode: z.enum(["fixed_per_pax", "percent"]),
  amount: z.number().int().min(1), // base currency integer if fixed_per_pax, or 1-100 if percent
  maxInstallments: z.number().int().min(1).max(24).default(12),
  fullPaymentDiscountPercent: z.number().min(0).max(20).default(0),
});
export type DpRule = z.infer<typeof DpRuleSchema>;

export const PackageSchema = z.object({
  id: z.string(),
  slug: z.string(),
  category: PackageCategorySchema,
  title: BilingualTextSchema,
  shortDescription: BilingualTextSchema,
  longDescription: BilingualTextSchema,
  baseCurrency: CurrencySchema,
  pricing: PackagePricingSchema,
  durationDays: z.number().int().min(1),
  durationNights: z.number().int().min(1),
  cities: z.array(z.string()),
  hotels: z.array(HotelSchema),
  airline: AirlineSchema,
  itinerary: z.array(ItineraryDaySchema),
  inclusions: z.array(BilingualTextSchema),
  exclusions: z.array(BilingualTextSchema),
  inclusionFlags: z.object({
    visa: z.boolean().default(true),
    ticket: z.boolean().default(true),
    hotel: z.boolean().default(true),
    meals: z.boolean().default(true),
    muthawwif: z.boolean().default(true),
    haramainTrain: z.boolean().default(false),
    cityTour: z.boolean().default(true),
    zamzam: z.boolean().default(true),
    kit: z.boolean().default(true),
    insurance: z.boolean().default(true),
  }),
  tags: z.array(z.string()),
  documentChecklist: z.array(DocumentRequirementSchema),
  dpRule: DpRuleSchema,
  cancellationPolicy: z.array(CancellationTierSchema),
  minPassportValidityMonths: z.number().int().min(6).max(18).default(8),
  heroImage: z.string(),
  gallery: z.array(z.string()),
  videoUrl: z.string().optional(),
  rating: z.number().min(0).max(5).default(4.9),
  reviewCount: z.number().int().min(0).default(0),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
  sortOrder: z.number().int().default(100),
  seoTitle: BilingualTextSchema.optional(),
  seoDescription: BilingualTextSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Package = z.infer<typeof PackageSchema>;

export const DepartureStatusSchema = z.enum([
  "open",
  "almost_full",
  "full",
  "closed",
  "departed",
  "completed",
  "cancelled",
]);
export type DepartureStatus = z.infer<typeof DepartureStatusSchema>;

export const DepartureSchema = z.object({
  id: z.string(),
  packageId: z.string(),
  departureDate: z.string(), // ISO UTC
  returnDate: z.string(), // ISO UTC
  flightNumberOutbound: z.string(),
  flightNumberReturn: z.string(),
  departureAirport: z.string(),
  meetingPoint: BilingualTextSchema,
  quota: z.number().int().min(1),
  priceOverride: PackagePricingSchema.partial().optional(),
  fullPaymentDeadlineDays: z.number().int().min(7).default(45),
  documentDeadlineDays: z.number().int().min(7).default(60),
  manasikDate: z.string().optional(),
  manasikLocation: BilingualTextSchema.optional(),
  tourLeaderId: z.string().optional(),
  tourLeaderName: z.string().optional(),
  tourLeaderPhone: z.string().optional(),
  status: DepartureStatusSchema.default("open"),
  waitlistEnabled: z.boolean().default(true),
  notes: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Departure = z.infer<typeof DepartureSchema>;

export const SeatCountSchema = z.object({
  quota: z.number().int().min(0),
  held: z.number().int().min(0),
  sold: z.number().int().min(0),
  available: z.number().int().min(0),
});
export type SeatCount = z.infer<typeof SeatCountSchema>;

export const HoldSchema = z.object({
  id: z.string(),
  departureId: z.string(),
  seats: z.number().int().min(1),
  roomBreakdown: z.record(z.string(), z.number().int().min(0)),
  userId: z.string().optional(),
  sessionToken: z.string().optional(),
  bookingId: z.string().optional(),
  status: z.enum(["active", "converted", "released", "expired"]),
  createdAt: z.string(),
  expiresAt: z.string(),
});
export type Hold = z.infer<typeof HoldSchema>;

export const WaitlistEntrySchema = z.object({
  id: z.string(),
  departureId: z.string(),
  name: z.string(),
  email: z.string().email(),
  phone: z.string(),
  seatsRequested: z.number().int().min(1),
  notifiedAt: z.string().optional(),
  createdAt: z.string(),
});
export type WaitlistEntry = z.infer<typeof WaitlistEntrySchema>;

export const BookingStatusSchema = z.enum([
  "held",
  "pending_dp",
  "confirmed",
  "installment",
  "paid_in_full",
  "overdue",
  "needs_review",
  "cancelled",
  "refunded",
  "departed",
  "completed",
]);
export type BookingStatus = z.infer<typeof BookingStatusSchema>;

export const BookingAddonSchema = z.object({
  code: z.string(),
  label: BilingualTextSchema,
  quantity: z.number().int().min(1),
  unitPriceBase: z.number().int().min(0),
  totalBase: z.number().int().min(0),
});
export type BookingAddon = z.infer<typeof BookingAddonSchema>;

export const BookingSchema = z.object({
  id: z.string(),
  code: z.string(),
  userId: z.string(),
  packageId: z.string(),
  packageSlug: z.string(),
  packageTitle: BilingualTextSchema,
  departureId: z.string(),
  departureDate: z.string(),
  returnDate: z.string(),
  holdId: z.string().optional(),
  status: BookingStatusSchema,
  baseCurrency: CurrencySchema,
  roomCounts: z.object({
    quad: z.number().int().min(0).default(0),
    triple: z.number().int().min(0).default(0),
    double: z.number().int().min(0).default(0),
    single: z.number().int().min(0).default(0),
    childWithBed: z.number().int().min(0).default(0),
    childNoBed: z.number().int().min(0).default(0),
    infant: z.number().int().min(0).default(0),
  }),
  totalSeats: z.number().int().min(1),
  pricingSnapshot: PackagePricingSchema,
  addons: z.array(BookingAddonSchema).default([]),
  promoCode: z.string().optional(),
  referralCode: z.string().optional(),
  subtotalBase: z.number().int().min(0),
  discountBase: z.number().int().min(0).default(0),
  groupDiscountBase: z.number().int().min(0).default(0),
  totalBase: z.number().int().min(0),
  dpAmountBase: z.number().int().min(0),
  paidBase: z.number().int().min(0).default(0),
  paidIdr: z.number().int().min(0).default(0),
  paymentPlan: z.enum(["dp_installment", "full"]),
  jamaahIds: z.array(z.string()),
  pdpConsentAt: z.string(),
  termsAcceptedAt: z.string(),
  bookingLocale: LocaleSchema.default("id"),
  notes: z.string().optional(),
  cancellationReason: z.string().optional(),
  refundAmountBase: z.number().int().min(0).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Booking = z.infer<typeof BookingSchema>;

export const JamaahSchema = z.object({
  id: z.string(),
  userId: z.string(),
  bookingId: z.string().optional(),
  fullNamePassport: z.string(),
  gender: z.enum(["male", "female"]),
  dateOfBirth: z.string(),
  nikEncrypted: z.string().default(""),
  passportNumberEncrypted: z.string().default(""),
  passportIssueDate: z.string().optional(),
  passportExpiryDate: z.string().optional(),
  passportIssuePlace: z.string().optional(),
  phone: z.string().default(""),
  relationToBooker: z.string().default("self"),
  mahramName: z.string().optional(),
  emergencyContactName: z.string().default(""),
  emergencyContactPhone: z.string().default(""),
  clothingSize: z.enum(["S", "M", "L", "XL", "XXL", "XXXL"]).default("L"),
  specialNeeds: z
    .object({
      wheelchair: z.boolean().default(false),
      elderly: z.boolean().default(false),
      diet: z.string().default(""),
      medicalNotesEncrypted: z.string().default(""),
    })
    .default({}),
  tags: z.array(z.string()).default([]),
  staffNotes: z.string().default(""),
  roomNumber: z.string().optional(),
  passportHandoverStatus: z
    .enum(["with_jamaah", "received_by_agency", "returned"])
    .default("with_jamaah"),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Jamaah = z.infer<typeof JamaahSchema>;

export const DocumentStatusSchema = z.enum([
  "missing",
  "uploaded",
  "in_review",
  "approved",
  "rejected",
]);
export type DocumentStatus = z.infer<typeof DocumentStatusSchema>;

export const DocumentRecordSchema = z.object({
  id: z.string(),
  jamaahId: z.string(),
  bookingId: z.string(),
  userId: z.string(),
  type: DocumentTypeSchema,
  fileName: z.string(),
  mimeType: z.string(),
  fileSize: z.number().int().min(0),
  blobUrl: z.string(),
  localDataBase64: z.string().optional(), // used in local zero-config mode when BLOB_READ_WRITE_TOKEN is absent
  status: DocumentStatusSchema,
  reviewerId: z.string().optional(),
  reviewerName: z.string().optional(),
  reviewedAt: z.string().optional(),
  rejectionReason: z.string().optional(),
  uploadedAt: z.string(),
  updatedAt: z.string(),
});
export type DocumentRecord = z.infer<typeof DocumentRecordSchema>;

export const VisaStatusSchema = z.enum([
  "waiting_documents",
  "ready_to_submit",
  "submitted",
  "issued",
  "rejected",
]);
export type VisaStatus = z.infer<typeof VisaStatusSchema>;

export const VisaRecordSchema = z.object({
  id: z.string(),
  jamaahId: z.string(),
  departureId: z.string(),
  bookingId: z.string(),
  userId: z.string(),
  status: VisaStatusSchema,
  visaNumber: z.string().optional(),
  eVisaDocId: z.string().optional(),
  submittedAt: z.string().optional(),
  issuedAt: z.string().optional(),
  notes: z.string().optional(),
  updatedBy: z.string().optional(),
  updatedAt: z.string(),
});
export type VisaRecord = z.infer<typeof VisaRecordSchema>;

export const InvoiceKindSchema = z.enum([
  "dp",
  "installment",
  "full",
  "partial",
  "addon",
  "refund",
]);
export type InvoiceKind = z.infer<typeof InvoiceKindSchema>;

export const InvoiceStatusSchema = z.enum([
  "scheduled",
  "pending",
  "pending_verification",
  "paid",
  "expired",
  "overdue",
  "cancelled",
  "refunded",
]);
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>;

export const InvoiceSchema = z.object({
  id: z.string(),
  invoiceNumber: z.string(),
  bookingId: z.string(),
  bookingCode: z.string(),
  userId: z.string(),
  kind: InvoiceKindSchema,
  installmentNumber: z.number().int().min(1).optional(),
  totalInstallments: z.number().int().min(1).optional(),
  baseCurrency: CurrencySchema,
  baseAmount: z.number().int().min(0),
  amountIdr: z.number().int().min(0),
  fxRate: z.number().int().min(1),
  fxRateDate: z.string(),
  status: InvoiceStatusSchema,
  dueAt: z.string(),
  paidAt: z.string().optional(),
  paymentMethod: z.string().optional(),
  paymentChannel: z.string().optional(),
  xenditId: z.string().optional(),
  xenditUrl: z.string().optional(),
  manualProofDocId: z.string().optional(),
  manualNote: z.string().optional(),
  verifiedBy: z.string().optional(),
  locale: LocaleSchema.default("id"),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Invoice = z.infer<typeof InvoiceSchema>;

export const FxRateSchema = z.object({
  rate: z.number().int().min(1000),
  effectiveAt: z.string(),
  setBy: z.string(),
  note: z.string().optional(),
});
export type FxRate = z.infer<typeof FxRateSchema>;

export const PromoCodeSchema = z.object({
  code: z.string(),
  description: BilingualTextSchema,
  type: z.enum(["fixed_idr", "percent"]),
  value: z.number().int().min(1),
  categories: z.array(PackageCategorySchema).default([]), // empty = all
  minPax: z.number().int().min(1).default(1),
  minDaysBeforeDeparture: z.number().int().min(0).default(0),
  isReferral: z.boolean().default(false),
  referralAgentName: z.string().optional(),
  commissionPercent: z.number().min(0).max(25).default(0),
  maxUses: z.number().int().min(1).optional(),
  usedCount: z.number().int().min(0).default(0),
  active: z.boolean().default(true),
  expiresAt: z.string().optional(),
  createdAt: z.string(),
});
export type PromoCode = z.infer<typeof PromoCodeSchema>;

export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  phone: z.string(),
  passwordHash: z.string(),
  role: RoleSchema,
  emailVerified: z.boolean().default(false),
  mustChangePassword: z.boolean().default(false),
  preferredLocale: LocaleSchema.default("id"),
  preferredCurrency: CurrencySchema.default("IDR"),
  elderlyMode: z.boolean().default(false),
  assignedDepartureIds: z.array(z.string()).default([]),
  deletionRequestedAt: z.string().optional(),
  active: z.boolean().default(true),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type User = z.infer<typeof UserSchema>;

export const SessionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  role: RoleSchema,
  userAgent: z.string().default(""),
  ip: z.string().default(""),
  createdAt: z.string(),
  lastActiveAt: z.string(),
  expiresAt: z.string(),
});
export type Session = z.infer<typeof SessionSchema>;

export const LeadSchema = z.object({
  id: z.string(),
  source: z.enum(["contact", "calculator", "whatsapp", "badal", "corporate", "savings"]),
  name: z.string(),
  email: z.string().default(""),
  phone: z.string(),
  packageSlug: z.string().optional(),
  message: z.string().default(""),
  status: z.enum(["new", "contacted", "qualified", "converted", "lost"]).default("new"),
  assignedTo: z.string().optional(),
  notes: z.string().default(""),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Lead = z.infer<typeof LeadSchema>;

export const ManasikSessionSchema = z.object({
  id: z.string(),
  departureId: z.string(),
  title: BilingualTextSchema,
  mode: z.enum(["offline", "online", "hybrid"]),
  scheduledAt: z.string(),
  location: BilingualTextSchema,
  meetingLink: z.string().optional(),
  materials: z
    .array(
      z.object({
        title: BilingualTextSchema,
        url: z.string(),
      }),
    )
    .default([]),
  attendeeIds: z.array(z.string()).default([]),
  createdAt: z.string(),
});
export type ManasikSession = z.infer<typeof ManasikSessionSchema>;

export const RoomAssignmentSchema = z.object({
  departureId: z.string(),
  roomNo: z.string(),
  roomType: RoomTypeSchema,
  genderPolicy: z.enum(["male", "female", "family"]),
  hotelName: z.string().optional(),
  jamaahIds: z.array(z.string()),
  updatedAt: z.string(),
});
export type RoomAssignment = z.infer<typeof RoomAssignmentSchema>;

export const KitStatusSchema = z.object({
  jamaahId: z.string(),
  bookingId: z.string(),
  departureId: z.string(),
  status: z.enum(["pending", "ready", "collected"]),
  items: z
    .array(z.string())
    .default(["Koper 24 inch", "Kain Ihram / Mukena", "Buku Doa", "Seragam Batik"]),
  pickupDate: z.string().optional(),
  collectedAt: z.string().optional(),
  notes: z.string().default(""),
  updatedAt: z.string(),
});
export type KitStatus = z.infer<typeof KitStatusSchema>;

export const SavingsEntrySchema = z.object({
  id: z.string(),
  userId: z.string(),
  amountIdr: z.number().int(),
  kind: z.enum(["deposit", "converted_to_dp", "withdrawal"]),
  note: z.string(),
  bookingId: z.string().optional(),
  createdAt: z.string(),
});
export type SavingsEntry = z.infer<typeof SavingsEntrySchema>;

export const ReviewSchema = z.object({
  id: z.string(),
  packageSlug: z.string(),
  departureId: z.string().optional(),
  authorName: z.string(),
  authorCity: z.string(),
  rating: z.number().int().min(1).max(5),
  comment: BilingualTextSchema,
  videoUrl: z.string().optional(),
  verifiedJamaah: z.boolean().default(true),
  approved: z.boolean().default(true),
  createdAt: z.string(),
});
export type Review = z.infer<typeof ReviewSchema>;

export const AnnouncementSchema = z.object({
  id: z.string(),
  departureId: z.string(),
  title: BilingualTextSchema,
  body: BilingualTextSchema,
  authorName: z.string(),
  createdAt: z.string(),
});
export type Announcement = z.infer<typeof AnnouncementSchema>;

export const AuditLogEntrySchema = z.object({
  id: z.string(),
  actorId: z.string(),
  actorName: z.string(),
  actorRole: RoleSchema,
  action: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  before: z.unknown().optional(),
  after: z.unknown().optional(),
  note: z.string().optional(),
  timestamp: z.string(),
});
export type AuditLogEntry = z.infer<typeof AuditLogEntrySchema>;

export const BusinessSettingsSchema = z.object({
  brandName: z.string().default("TravelLab"),
  legalName: z.string().default("PT TravelLab Wisata Nusantara"),
  ppiuNumber: z.string().default("U.241/2023"),
  pihkNumber: z.string().default("HK.089/2024"),
  siskopatuhUrl: z.string().default("https://simpu.kemenag.go.id"),
  memberships: z.array(z.string()).default(["IATA", "ASITA", "AMPHURI"]),
  whatsappNumber: z.string().default("6281234567890"),
  email: z.string().default("salam@travellab.id"),
  phone: z.string().default("+62 21 5550 8899"),
  officeAddress: BilingualTextSchema,
  officeHours: BilingualTextSchema,
  mapsEmbedUrl: z.string().default(""),
  bankAccounts: z
    .array(
      z.object({
        bank: z.string(),
        accountNumber: z.string(),
        accountHolder: z.string(),
      }),
    )
    .default([]),
  holdDurationMinutes: z.number().int().min(5).max(60).default(15),
  defaultFullPaymentDays: z.number().int().min(7).max(120).default(45),
  defaultDocumentDays: z.number().int().min(7).max(120).default(60),
  almostFullThreshold: z.number().int().min(1).max(30).default(10),
  overdueGraceDays: z.number().int().min(1).max(30).default(7),
  documentRetentionMonths: z.number().int().min(3).max(60).default(12),
  announcementBar: BilingualTextSchema,
  announcementBarActive: z.boolean().default(true),
  emergencyContacts: z
    .array(
      z.object({
        label: BilingualTextSchema,
        phone: z.string(),
      }),
    )
    .default([]),
});
export type BusinessSettings = z.infer<typeof BusinessSettingsSchema>;

export const ArticleSchema = z.object({
  id: z.string(),
  slug: z.string(),
  category: z.enum(["umrah", "hajj", "halal-tour", "tips"]),
  title: BilingualTextSchema,
  excerpt: BilingualTextSchema,
  body: BilingualTextSchema,
  coverImage: z.string(),
  author: z.string(),
  publishedAt: z.string(),
  published: z.boolean().default(true),
});
export type Article = z.infer<typeof ArticleSchema>;

export const FaqItemSchema = z.object({
  id: z.string(),
  category: z.enum(["general", "booking", "payment", "documents", "trip"]),
  question: BilingualTextSchema,
  answer: BilingualTextSchema,
  order: z.number().int().default(0),
});
export type FaqItem = z.infer<typeof FaqItemSchema>;

export const DoaItemSchema = z.object({
  id: z.string(),
  stepOrder: z.number().int(),
  ritual: z.enum(["umrah", "hajj"]),
  title: BilingualTextSchema,
  description: BilingualTextSchema,
  arabic: z.string(),
  latin: z.string(),
  translation: BilingualTextSchema,
  videoUrl: z.string().optional(),
});
export type DoaItem = z.infer<typeof DoaItemSchema>;

export const BackupMetaSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  createdBy: z.string(),
  keyCount: z.number().int(),
  sizeBytes: z.number().int(),
  blobUrl: z.string().optional(),
  storage: z.enum(["vercel_blob", "local_memory"]),
});
export type BackupMeta = z.infer<typeof BackupMetaSchema>;
