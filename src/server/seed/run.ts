import bcrypt from "bcryptjs";
import { addDays, subDays } from "date-fns";
import { encryptSensitive } from "@/lib/crypto";
import { DEFAULT_FX_RATE } from "@/lib/money";
import { bookingsRepo } from "@/server/repositories/bookings.repo";
import { departuresRepo } from "@/server/repositories/departures.repo";
import { DEFAULT_SETTINGS, opsRepo } from "@/server/repositories/ops.repo";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { paymentsRepo } from "@/server/repositories/payments.repo";
import { usersRepo } from "@/server/repositories/users.repo";
import { SEED_ARTICLES, SEED_DOA, SEED_FAQS, SEED_PROMOS, SEED_REVIEWS } from "./content";
import { SEED_PACKAGES } from "./packages";
import type { Departure, User } from "@/types/schemas";

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || "TravelLabDemo123!";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "TravelLabAdmin123!";

// Precomputed or fast runtime hash (cost 10 in seed for quick startup in memory; auth uses cost 12 for new passwords)
let cachedDemoHash: string | null = null;
let cachedAdminHash: string | null = null;

async function getHashes() {
  if (!cachedDemoHash) {
    cachedDemoHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  }
  if (!cachedAdminHash) {
    cachedAdminHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  }
  return { demoHash: cachedDemoHash, adminHash: cachedAdminHash };
}

export async function seedDatabase(): Promise<{
  packages: number;
  departures: number;
  users: number;
}> {
  const now = new Date();
  const nowIso = now.toISOString();
  const { demoHash, adminHash } = await getHashes();

  // 1. Settings & FX rate
  await opsRepo.saveSettings(DEFAULT_SETTINGS);
  await paymentsRepo.setFxRate({
    rate: DEFAULT_FX_RATE,
    effectiveAt: subDays(now, 10).toISOString(),
    setBy: "H. Abdullah Rahman",
    note: "Kurs acuan awal TravelLab",
  });

  // 2. Demo Users (§15)
  const demoUsers: User[] = [
    {
      id: "user-jamaah-1",
      name: "Bapak Ahmad Fauzi",
      email: "jamaah@travellab.id",
      phone: "6281211112222",
      passwordHash: demoHash,
      role: "jamaah",
      emailVerified: true,
      mustChangePassword: false,
      preferredLocale: "id",
      preferredCurrency: "IDR",
      elderlyMode: false,
      assignedDepartureIds: [],
      active: true,
      createdAt: subDays(now, 45).toISOString(),
      updatedAt: nowIso,
    },
    {
      id: "user-jamaah-2",
      name: "Ibu Siti Rahmawati",
      email: "siti@travellab.id",
      phone: "6281233334444",
      passwordHash: demoHash,
      role: "jamaah",
      emailVerified: true,
      mustChangePassword: false,
      preferredLocale: "id",
      preferredCurrency: "IDR",
      elderlyMode: false,
      assignedDepartureIds: [],
      active: true,
      createdAt: subDays(now, 60).toISOString(),
      updatedAt: nowIso,
    },
    {
      id: "user-cs-1",
      name: "Rina Kartika",
      email: "cs@travellab.id",
      phone: "6281255551111",
      passwordHash: demoHash,
      role: "cs",
      emailVerified: true,
      mustChangePassword: false,
      preferredLocale: "id",
      preferredCurrency: "IDR",
      elderlyMode: false,
      assignedDepartureIds: [],
      active: true,
      createdAt: subDays(now, 90).toISOString(),
      updatedAt: nowIso,
    },
    {
      id: "user-docs-1",
      name: "Dimas Pratama",
      email: "dokumen@travellab.id",
      phone: "6281255552222",
      passwordHash: demoHash,
      role: "documents",
      emailVerified: true,
      mustChangePassword: false,
      preferredLocale: "id",
      preferredCurrency: "IDR",
      elderlyMode: false,
      assignedDepartureIds: [],
      active: true,
      createdAt: subDays(now, 90).toISOString(),
      updatedAt: nowIso,
    },
    {
      id: "user-finance-1",
      name: "Yusuf Hidayat",
      email: "finance@travellab.id",
      phone: "6281255553333",
      passwordHash: demoHash,
      role: "finance",
      emailVerified: true,
      mustChangePassword: false,
      preferredLocale: "id",
      preferredCurrency: "IDR",
      elderlyMode: false,
      assignedDepartureIds: [],
      active: true,
      createdAt: subDays(now, 90).toISOString(),
      updatedAt: nowIso,
    },
    {
      id: "user-tl-1",
      name: "Ustadz Hasan Basri",
      email: "tourleader@travellab.id",
      phone: "6281255554444",
      passwordHash: demoHash,
      role: "tour_leader",
      emailVerified: true,
      mustChangePassword: false,
      preferredLocale: "id",
      preferredCurrency: "IDR",
      elderlyMode: false,
      assignedDepartureIds: ["dep-umroh-reg-9-1", "dep-umroh-turki-12-1"],
      active: true,
      createdAt: subDays(now, 90).toISOString(),
      updatedAt: nowIso,
    },
    {
      id: "user-admin-1",
      name: "H. Abdullah Rahman",
      email: "admin@travellab.id",
      phone: "6281255559999",
      passwordHash: adminHash,
      role: "admin",
      emailVerified: true,
      mustChangePassword: false,
      preferredLocale: "id",
      preferredCurrency: "IDR",
      elderlyMode: false,
      assignedDepartureIds: [],
      active: true,
      createdAt: subDays(now, 120).toISOString(),
      updatedAt: nowIso,
    },
    {
      id: "user-admin-2",
      name: "Hj. Fatimah Zahra",
      email: "admin2@travellab.id",
      phone: "6281255558888",
      passwordHash: adminHash,
      role: "admin",
      emailVerified: true,
      mustChangePassword: false,
      preferredLocale: "id",
      preferredCurrency: "IDR",
      elderlyMode: false,
      assignedDepartureIds: [],
      active: true,
      createdAt: subDays(now, 120).toISOString(),
      updatedAt: nowIso,
    },
  ];

  for (const user of demoUsers) {
    await usersRepo.saveUser(user);
  }

  // 3. Packages & Departures (2 to 4 departures per package across next 12 months)
  let departureCount = 0;
  for (let pIdx = 0; pIdx < SEED_PACKAGES.length; pIdx++) {
    const pkg = SEED_PACKAGES[pIdx]!;
    await packagesRepo.save(pkg);

    const offsetsDays =
      pIdx % 3 === 0 ? [55, 110, 195, 260] : pIdx % 3 === 1 ? [70, 145, 230] : [85, 175];

    for (let dIdx = 0; dIdx < offsetsDays.length; dIdx++) {
      const offset = offsetsDays[dIdx]!;
      const depDate = addDays(now, offset);
      const retDate = addDays(depDate, pkg.durationDays);
      const depId = `dep-${pkg.id.replace("pkg-", "")}-${dIdx + 1}`;

      let quota = 45;
      let sold = 18 + ((pIdx * 3 + dIdx * 5) % 15);
      let status: Departure["status"] = "open";

      // Ensure at least one almost_full and one full departure with waitlist
      if (pkg.id === "pkg-umroh-reg-9" && dIdx === 0) {
        quota = 45;
        sold = 39; // 6 seats left -> almost_full
        status = "almost_full";
      } else if (pkg.id === "pkg-umroh-turki-12" && dIdx === 0) {
        quota = 40;
        sold = 40; // 0 seats left -> full with waitlist
        status = "full";
      } else if (pkg.id === "pkg-umroh-ramadhan-15" && dIdx === 0) {
        quota = 35;
        sold = 30; // 5 seats left -> almost_full
        status = "almost_full";
      }

      const dep: Departure = {
        id: depId,
        packageId: pkg.id,
        departureDate: depDate.toISOString(),
        returnDate: retDate.toISOString(),
        flightNumberOutbound: `${pkg.airline.code} ${816 + pIdx}`,
        flightNumberReturn: `${pkg.airline.code} ${817 + pIdx}`,
        departureAirport: pkg.airline.departureAirport,
        meetingPoint: {
          id: `Bandara Soekarno-Hatta Terminal 3 Internasional Gate ${2 + (pIdx % 5)}`,
          en: `Soekarno-Hatta International Airport Terminal 3 Gate ${2 + (pIdx % 5)}`,
        },
        quota,
        fullPaymentDeadlineDays: 45,
        documentDeadlineDays: 60,
        manasikDate: subDays(depDate, 14).toISOString(),
        manasikLocation: {
          id: "Auditorium Menara TravelLab Lt. 5 & Zoom Live",
          en: "TravelLab Tower 5th Floor Auditorium & Zoom Live",
        },
        tourLeaderId: "user-tl-1",
        tourLeaderName: "Ustadz Hasan Basri",
        tourLeaderPhone: "+62 812 5555 4444",
        status,
        waitlistEnabled: true,
        createdAt: subDays(now, 30).toISOString(),
        updatedAt: nowIso,
      };

      await departuresRepo.save(dep, sold);
      departureCount++;
    }
  }

  // Waitlist entry on full departure
  await departuresRepo.addWaitlist({
    id: "wl-seed-1",
    departureId: "dep-umroh-turki-12-1",
    name: "Dewi Anggraini",
    email: "dewi.anggraini@example.com",
    phone: "6281399990000",
    seatsRequested: 2,
    createdAt: subDays(now, 2).toISOString(),
  });

  // 4. Promos, FAQs, Reviews, Articles, Doa
  for (const promo of SEED_PROMOS) {
    await paymentsRepo.savePromo(promo);
  }
  await opsRepo.saveFaqs(SEED_FAQS);
  for (const review of SEED_REVIEWS) {
    await opsRepo.saveReview(review);
  }
  await opsRepo.saveArticles(SEED_ARTICLES);
  await opsRepo.saveDoaList(SEED_DOA);

  // 5. Seed Bookings, Jamaah, Documents, Visas, Invoices, Manasik, Rooms, Kits, Savings, Leads
  const pkg1 = SEED_PACKAGES[0]!;
  const pkg3 = SEED_PACKAGES[2]!;
  const pkg7 = SEED_PACKAGES[6]!;
  const dep1 = (await departuresRepo.findById("dep-umroh-reg-9-1"))!;
  const dep2 = (await departuresRepo.findById("dep-umroh-turki-12-2"))!;
  const depHajj = (await departuresRepo.findById("dep-haji-khusus-26-1"))!;

  // Family booking for Bapak Ahmad Fauzi (3 jamaah, installments in progress)
  const jamaahAhmadIds = ["jam-ahmad-1", "jam-ahmad-2", "jam-ahmad-3"];
  const ahmadFamily = [
    {
      id: "jam-ahmad-1",
      fullNamePassport: "AHMAD FAUZI",
      gender: "male" as const,
      dob: "1978-04-12",
      nik: "3174011204780001",
      passport: "C8821450",
      expiry: "2029-06-15",
      relation: "self",
      size: "XL" as const,
    },
    {
      id: "jam-ahmad-2",
      fullNamePassport: "AMINAH ZAHRA",
      gender: "female" as const,
      dob: "1981-09-23",
      nik: "3174016309810002",
      passport: "C8821451",
      expiry: "2029-06-15",
      relation: "spouse",
      mahram: "AHMAD FAUZI",
      size: "L" as const,
    },
    {
      id: "jam-ahmad-3",
      fullNamePassport: "MUHAMMAD FARHAN FAUZI",
      gender: "male" as const,
      dob: "2006-02-10",
      nik: "3174011002060003",
      passport: "C8821452",
      expiry: "2027-04-01", // short expiry to demonstrate warning
      relation: "child",
      size: "M" as const,
    },
  ];

  for (const jf of ahmadFamily) {
    await bookingsRepo.saveJamaah({
      id: jf.id,
      userId: "user-jamaah-1",
      bookingId: "bkg-seed-ahmad",
      fullNamePassport: jf.fullNamePassport,
      gender: jf.gender,
      dateOfBirth: jf.dob,
      nikEncrypted: encryptSensitive(jf.nik),
      passportNumberEncrypted: encryptSensitive(jf.passport),
      passportIssueDate: "2024-06-15",
      passportExpiryDate: jf.expiry,
      passportIssuePlace: "Jakarta Selatan",
      phone: "6281211112222",
      relationToBooker: jf.relation,
      mahramName: jf.mahram,
      emergencyContactName: "H. Ridwan Fauzi",
      emergencyContactPhone: "628119876543",
      clothingSize: jf.size,
      specialNeeds: {
        wheelchair: false,
        elderly: false,
        diet: "",
        medicalNotesEncrypted: encryptSensitive("Tidak ada alergi khusus"),
      },
      tags: ["Keluarga"],
      staffNotes: "Keluarga sangat kooperatif",
      roomNumber: "502",
      passportHandoverStatus: "received_by_agency",
      createdAt: subDays(now, 30).toISOString(),
      updatedAt: nowIso,
    });
  }

  const ahmadTotal = pkg1.pricing.triple * 3; // 100.500.000
  const ahmadDp = 15000000;
  await bookingsRepo.saveBooking({
    id: "bkg-seed-ahmad",
    code: "TL-UMR-2701-8K3D",
    userId: "user-jamaah-1",
    packageId: pkg1.id,
    packageSlug: pkg1.slug,
    packageTitle: pkg1.title,
    departureId: dep1.id,
    departureDate: dep1.departureDate,
    returnDate: dep1.returnDate,
    status: "installment",
    baseCurrency: "IDR",
    roomCounts: {
      quad: 0,
      triple: 3,
      double: 0,
      single: 0,
      childWithBed: 0,
      childNoBed: 0,
      infant: 0,
    },
    totalSeats: 3,
    pricingSnapshot: pkg1.pricing,
    addons: [],
    subtotalBase: ahmadTotal,
    discountBase: 1000000,
    groupDiscountBase: 0,
    totalBase: ahmadTotal - 1000000, // 99.500.000
    dpAmountBase: ahmadDp,
    paidBase: 43166666, // DP + Installment 1 paid
    paidIdr: 43166666,
    paymentPlan: "dp_installment",
    jamaahIds: jamaahAhmadIds,
    promoCode: "UMROH2027",
    pdpConsentAt: subDays(now, 30).toISOString(),
    termsAcceptedAt: subDays(now, 30).toISOString(),
    bookingLocale: "id",
    createdAt: subDays(now, 30).toISOString(),
    updatedAt: nowIso,
  });

  // Invoices for Ahmad (DP paid, Inst 1 paid, Inst 2 due soon, Inst 3 scheduled)
  await paymentsRepo.saveInvoice({
    id: "inv-ahmad-dp",
    invoiceNumber: "INV-2026-0001",
    bookingId: "bkg-seed-ahmad",
    bookingCode: "TL-UMR-2701-8K3D",
    userId: "user-jamaah-1",
    kind: "dp",
    baseCurrency: "IDR",
    baseAmount: ahmadDp,
    amountIdr: ahmadDp,
    fxRate: DEFAULT_FX_RATE,
    fxRateDate: subDays(now, 30).toISOString(),
    status: "paid",
    dueAt: subDays(now, 29).toISOString(),
    paidAt: subDays(now, 30).toISOString(),
    paymentMethod: "VIRTUAL_ACCOUNT",
    paymentChannel: "BCA",
    xenditId: "sim_inv_ahmad_dp",
    locale: "id",
    createdAt: subDays(now, 30).toISOString(),
    updatedAt: subDays(now, 30).toISOString(),
  });

  await paymentsRepo.saveInvoice({
    id: "inv-ahmad-inst-1",
    invoiceNumber: "INV-2026-0002",
    bookingId: "bkg-seed-ahmad",
    bookingCode: "TL-UMR-2701-8K3D",
    userId: "user-jamaah-1",
    kind: "installment",
    installmentNumber: 1,
    totalInstallments: 3,
    baseCurrency: "IDR",
    baseAmount: 28166666,
    amountIdr: 28166666,
    fxRate: DEFAULT_FX_RATE,
    fxRateDate: subDays(now, 15).toISOString(),
    status: "paid",
    dueAt: subDays(now, 10).toISOString(),
    paidAt: subDays(now, 12).toISOString(),
    paymentMethod: "VIRTUAL_ACCOUNT",
    paymentChannel: "BSI",
    xenditId: "sim_inv_ahmad_i1",
    locale: "id",
    createdAt: subDays(now, 30).toISOString(),
    updatedAt: subDays(now, 12).toISOString(),
  });

  await paymentsRepo.saveInvoice({
    id: "inv-ahmad-inst-2",
    invoiceNumber: "INV-2026-0003",
    bookingId: "bkg-seed-ahmad",
    bookingCode: "TL-UMR-2701-8K3D",
    userId: "user-jamaah-1",
    kind: "installment",
    installmentNumber: 2,
    totalInstallments: 3,
    baseCurrency: "IDR",
    baseAmount: 28166666,
    amountIdr: 28166666,
    fxRate: DEFAULT_FX_RATE,
    fxRateDate: nowIso,
    status: "pending",
    dueAt: addDays(now, 5).toISOString(),
    locale: "id",
    createdAt: subDays(now, 30).toISOString(),
    updatedAt: nowIso,
  });

  await paymentsRepo.saveInvoice({
    id: "inv-ahmad-inst-3",
    invoiceNumber: "INV-2026-0004",
    bookingId: "bkg-seed-ahmad",
    bookingCode: "TL-UMR-2701-8K3D",
    userId: "user-jamaah-1",
    kind: "installment",
    installmentNumber: 3,
    totalInstallments: 3,
    baseCurrency: "IDR",
    baseAmount: 28166668,
    amountIdr: 28166668,
    fxRate: DEFAULT_FX_RATE,
    fxRateDate: nowIso,
    status: "scheduled",
    dueAt: addDays(now, 10).toISOString(),
    locale: "id",
    createdAt: subDays(now, 30).toISOString(),
    updatedAt: nowIso,
  });

  // Documents in varied statuses for Ahmad's family
  const samplePdfB64 = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF").toString(
    "base64",
  );
  const sampleSvgB64 = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260"><rect width="400" height="260" fill="#1D2D4A"/><text x="200" y="135" fill="#C8952A" font-size="22" text-anchor="middle">Sample TravelLab Document</text></svg>`,
  ).toString("base64");

  await bookingsRepo.saveDocument({
    id: "doc-ahmad-passport",
    jamaahId: "jam-ahmad-1",
    bookingId: "bkg-seed-ahmad",
    userId: "user-jamaah-1",
    type: "passport",
    fileName: "paspor-ahmad-fauzi.png",
    mimeType: "image/svg+xml",
    fileSize: 2048,
    blobUrl: "local://doc-ahmad-passport",
    localDataBase64: sampleSvgB64,
    status: "approved",
    reviewerId: "user-docs-1",
    reviewerName: "Dimas Pratama",
    reviewedAt: subDays(now, 10).toISOString(),
    uploadedAt: subDays(now, 14).toISOString(),
    updatedAt: subDays(now, 10).toISOString(),
  });

  await bookingsRepo.saveDocument({
    id: "doc-ahmad-ktp",
    jamaahId: "jam-ahmad-1",
    bookingId: "bkg-seed-ahmad",
    userId: "user-jamaah-1",
    type: "ktp",
    fileName: "ktp-ahmad-fauzi.png",
    mimeType: "image/svg+xml",
    fileSize: 1850,
    blobUrl: "local://doc-ahmad-ktp",
    localDataBase64: sampleSvgB64,
    status: "uploaded",
    uploadedAt: subDays(now, 2).toISOString(),
    updatedAt: subDays(now, 2).toISOString(),
  });

  await bookingsRepo.saveDocument({
    id: "doc-aminah-photo",
    jamaahId: "jam-ahmad-2",
    bookingId: "bkg-seed-ahmad",
    userId: "user-jamaah-1",
    type: "photo",
    fileName: "foto-aminah.png",
    mimeType: "image/svg+xml",
    fileSize: 1620,
    blobUrl: "local://doc-aminah-photo",
    localDataBase64: sampleSvgB64,
    status: "rejected",
    reviewerId: "user-docs-1",
    reviewerName: "Dimas Pratama",
    reviewedAt: subDays(now, 1).toISOString(),
    rejectionReason: "Latar belakang foto belum putih bersih dan foto sedikit buram.",
    uploadedAt: subDays(now, 4).toISOString(),
    updatedAt: subDays(now, 1).toISOString(),
  });

  await bookingsRepo.saveDocument({
    id: "doc-farhan-passport",
    jamaahId: "jam-ahmad-3",
    bookingId: "bkg-seed-ahmad",
    userId: "user-jamaah-1",
    type: "passport",
    fileName: "paspor-farhan.pdf",
    mimeType: "application/pdf",
    fileSize: 4096,
    blobUrl: "local://doc-farhan-passport",
    localDataBase64: samplePdfB64,
    status: "in_review",
    uploadedAt: subDays(now, 1).toISOString(),
    updatedAt: subDays(now, 1).toISOString(),
  });

  // Visas for Ahmad family
  await bookingsRepo.saveVisa({
    id: "visa-ahmad-1",
    jamaahId: "jam-ahmad-1",
    departureId: dep1.id,
    bookingId: "bkg-seed-ahmad",
    userId: "user-jamaah-1",
    status: "submitted",
    submittedAt: subDays(now, 3).toISOString(),
    updatedBy: "Dimas Pratama",
    updatedAt: subDays(now, 3).toISOString(),
  });
  await bookingsRepo.saveVisa({
    id: "visa-ahmad-2",
    jamaahId: "jam-ahmad-2",
    departureId: dep1.id,
    bookingId: "bkg-seed-ahmad",
    userId: "user-jamaah-1",
    status: "waiting_documents",
    updatedAt: nowIso,
  });
  await bookingsRepo.saveVisa({
    id: "visa-ahmad-3",
    jamaahId: "jam-ahmad-3",
    departureId: dep1.id,
    bookingId: "bkg-seed-ahmad",
    userId: "user-jamaah-1",
    status: "waiting_documents",
    updatedAt: nowIso,
  });

  // Booking 2: Ibu Siti Rahmawati (Paid in full, visa ISSUED!)
  await bookingsRepo.saveJamaah({
    id: "jam-siti-1",
    userId: "user-jamaah-2",
    bookingId: "bkg-seed-siti",
    fullNamePassport: "SITI RAHMAWATI",
    gender: "female",
    dateOfBirth: "1972-11-08",
    nikEncrypted: encryptSensitive("3273014811720004"),
    passportNumberEncrypted: encryptSensitive("C7739102"),
    passportIssueDate: "2024-02-10",
    passportExpiryDate: "2029-02-10",
    passportIssuePlace: "Bandung",
    phone: "6281233334444",
    relationToBooker: "self",
    emergencyContactName: "Bapak Rahman",
    emergencyContactPhone: "6281299887766",
    clothingSize: "L",
    specialNeeds: {
      wheelchair: false,
      elderly: true,
      diet: "Rendah gula",
      medicalNotesEncrypted: encryptSensitive("Hipertensi ringan terkontrol"),
    },
    tags: ["VIP", "Repeat Customer"],
    staffNotes: "Sudah pernah umroh bersama TravelLab tahun 2024",
    roomNumber: "504",
    passportHandoverStatus: "received_by_agency",
    createdAt: subDays(now, 50).toISOString(),
    updatedAt: nowIso,
  });

  await bookingsRepo.saveBooking({
    id: "bkg-seed-siti",
    code: "TL-UMR-2701-9P2M",
    userId: "user-jamaah-2",
    packageId: pkg1.id,
    packageSlug: pkg1.slug,
    packageTitle: pkg1.title,
    departureId: dep1.id,
    departureDate: dep1.departureDate,
    returnDate: dep1.returnDate,
    status: "paid_in_full",
    baseCurrency: "IDR",
    roomCounts: {
      quad: 0,
      triple: 0,
      double: 1,
      single: 0,
      childWithBed: 0,
      childNoBed: 0,
      infant: 0,
    },
    totalSeats: 1,
    pricingSnapshot: pkg1.pricing,
    addons: [],
    subtotalBase: pkg1.pricing.double,
    discountBase: 720000,
    groupDiscountBase: 0,
    totalBase: pkg1.pricing.double - 720000,
    dpAmountBase: 5000000,
    paidBase: pkg1.pricing.double - 720000,
    paidIdr: pkg1.pricing.double - 720000,
    paymentPlan: "full",
    jamaahIds: ["jam-siti-1"],
    pdpConsentAt: subDays(now, 50).toISOString(),
    termsAcceptedAt: subDays(now, 50).toISOString(),
    bookingLocale: "id",
    createdAt: subDays(now, 50).toISOString(),
    updatedAt: subDays(now, 10).toISOString(),
  });

  await paymentsRepo.saveInvoice({
    id: "inv-siti-full",
    invoiceNumber: "INV-2026-0005",
    bookingId: "bkg-seed-siti",
    bookingCode: "TL-UMR-2701-9P2M",
    userId: "user-jamaah-2",
    kind: "full",
    baseCurrency: "IDR",
    baseAmount: pkg1.pricing.double - 720000,
    amountIdr: pkg1.pricing.double - 720000,
    fxRate: DEFAULT_FX_RATE,
    fxRateDate: subDays(now, 50).toISOString(),
    status: "paid",
    dueAt: subDays(now, 49).toISOString(),
    paidAt: subDays(now, 50).toISOString(),
    paymentMethod: "VIRTUAL_ACCOUNT",
    paymentChannel: "MANDIRI",
    xenditId: "sim_inv_siti_full",
    locale: "id",
    createdAt: subDays(now, 50).toISOString(),
    updatedAt: subDays(now, 50).toISOString(),
  });

  await bookingsRepo.saveDocument({
    id: "doc-siti-evisa",
    jamaahId: "jam-siti-1",
    bookingId: "bkg-seed-siti",
    userId: "user-jamaah-2",
    type: "other",
    fileName: "e-visa-SITI-RAHMAWATI-C7739102.pdf",
    mimeType: "application/pdf",
    fileSize: 8192,
    blobUrl: "local://doc-siti-evisa",
    localDataBase64: samplePdfB64,
    status: "approved",
    reviewerId: "user-docs-1",
    reviewerName: "Dimas Pratama",
    reviewedAt: subDays(now, 5).toISOString(),
    uploadedAt: subDays(now, 5).toISOString(),
    updatedAt: subDays(now, 5).toISOString(),
  });

  await bookingsRepo.saveDocument({
    id: "doc-siti-passport",
    jamaahId: "jam-siti-1",
    bookingId: "bkg-seed-siti",
    userId: "user-jamaah-2",
    type: "passport",
    fileName: "paspor-siti-rahmawati.png",
    mimeType: "image/svg+xml",
    fileSize: 2048,
    blobUrl: "local://doc-siti-passport",
    localDataBase64: sampleSvgB64,
    status: "approved",
    reviewerId: "user-docs-1",
    reviewerName: "Dimas Pratama",
    reviewedAt: subDays(now, 20).toISOString(),
    uploadedAt: subDays(now, 22).toISOString(),
    updatedAt: subDays(now, 20).toISOString(),
  });

  await bookingsRepo.saveVisa({
    id: "visa-siti-1",
    jamaahId: "jam-siti-1",
    departureId: dep1.id,
    bookingId: "bkg-seed-siti",
    userId: "user-jamaah-2",
    status: "issued",
    visaNumber: "KSA-UMR-2027-994182",
    eVisaDocId: "doc-siti-evisa",
    submittedAt: subDays(now, 14).toISOString(),
    issuedAt: subDays(now, 5).toISOString(),
    updatedBy: "Dimas Pratama",
    updatedAt: subDays(now, 5).toISOString(),
  });

  // Booking 3: Overdue USD Hajj booking to demonstrate overdue flag + USD invoice locking
  await bookingsRepo.saveBooking({
    id: "bkg-seed-overdue",
    code: "TL-HAJ-2702-4X7N",
    userId: "user-jamaah-2",
    packageId: pkg7.id,
    packageSlug: pkg7.slug,
    packageTitle: pkg7.title,
    departureId: depHajj.id,
    departureDate: depHajj.departureDate,
    returnDate: depHajj.returnDate,
    status: "overdue",
    baseCurrency: "USD",
    roomCounts: {
      quad: 1,
      triple: 0,
      double: 0,
      single: 0,
      childWithBed: 0,
      childNoBed: 0,
      infant: 0,
    },
    totalSeats: 1,
    pricingSnapshot: pkg7.pricing,
    addons: [],
    subtotalBase: pkg7.pricing.quad,
    discountBase: 0,
    groupDiscountBase: 0,
    totalBase: pkg7.pricing.quad,
    dpAmountBase: 500000,
    paidBase: 500000,
    paidIdr: 5000 * DEFAULT_FX_RATE,
    paymentPlan: "dp_installment",
    jamaahIds: ["jam-siti-1"],
    pdpConsentAt: subDays(now, 60).toISOString(),
    termsAcceptedAt: subDays(now, 60).toISOString(),
    bookingLocale: "id",
    createdAt: subDays(now, 60).toISOString(),
    updatedAt: nowIso,
  });

  await paymentsRepo.saveInvoice({
    id: "inv-hajj-overdue",
    invoiceNumber: "INV-2026-0006",
    bookingId: "bkg-seed-overdue",
    bookingCode: "TL-HAJ-2702-4X7N",
    userId: "user-jamaah-2",
    kind: "installment",
    installmentNumber: 1,
    totalInstallments: 4,
    baseCurrency: "USD",
    baseAmount: 262500, // US$ 2,625.00
    amountIdr: 2625 * DEFAULT_FX_RATE,
    fxRate: DEFAULT_FX_RATE,
    fxRateDate: subDays(now, 20).toISOString(),
    status: "overdue",
    dueAt: subDays(now, 5).toISOString(),
    locale: "id",
    createdAt: subDays(now, 45).toISOString(),
    updatedAt: nowIso,
  });

  // Booking 4: Pending DP booking on Umroh Plus Turki
  await bookingsRepo.saveBooking({
    id: "bkg-seed-pending",
    code: "TL-UMR-2703-2C9Q",
    userId: "user-jamaah-1",
    packageId: pkg3.id,
    packageSlug: pkg3.slug,
    packageTitle: pkg3.title,
    departureId: dep2.id,
    departureDate: dep2.departureDate,
    returnDate: dep2.returnDate,
    status: "pending_dp",
    baseCurrency: "IDR",
    roomCounts: {
      quad: 0,
      triple: 0,
      double: 2,
      single: 0,
      childWithBed: 0,
      childNoBed: 0,
      infant: 0,
    },
    totalSeats: 2,
    pricingSnapshot: pkg3.pricing,
    addons: [],
    subtotalBase: pkg3.pricing.double * 2,
    discountBase: 0,
    groupDiscountBase: 0,
    totalBase: pkg3.pricing.double * 2,
    dpAmountBase: 15000000,
    paidBase: 0,
    paidIdr: 0,
    paymentPlan: "dp_installment",
    jamaahIds: ["jam-ahmad-1", "jam-ahmad-2"],
    pdpConsentAt: subDays(now, 1).toISOString(),
    termsAcceptedAt: subDays(now, 1).toISOString(),
    bookingLocale: "id",
    createdAt: subDays(now, 1).toISOString(),
    updatedAt: nowIso,
  });

  // Rooms & Kits
  await bookingsRepo.saveRoom({
    departureId: dep1.id,
    roomNo: "502",
    roomType: "triple",
    genderPolicy: "family",
    hotelName: "Swissotel Al Maqam Makkah",
    jamaahIds: jamaahAhmadIds,
    updatedAt: nowIso,
  });
  await bookingsRepo.saveRoom({
    departureId: dep1.id,
    roomNo: "504",
    roomType: "double",
    genderPolicy: "female",
    hotelName: "Swissotel Al Maqam Makkah",
    jamaahIds: ["jam-siti-1"],
    updatedAt: nowIso,
  });

  await bookingsRepo.saveKit({
    jamaahId: "jam-ahmad-1",
    bookingId: "bkg-seed-ahmad",
    departureId: dep1.id,
    status: "ready",
    items: ["Koper 24 inch", "Kain Ihram", "Buku Doa & Panduan", "Seragam Batik TravelLab"],
    pickupDate: subDays(new Date(dep1.departureDate), 14).toISOString(),
    notes: "Siap diambil saat Manasik",
    updatedAt: nowIso,
  });
  await bookingsRepo.saveKit({
    jamaahId: "jam-siti-1",
    bookingId: "bkg-seed-siti",
    departureId: dep1.id,
    status: "collected",
    items: ["Koper 24 inch", "Mukena Eksklusif", "Buku Doa & Panduan", "Seragam Batik TravelLab"],
    collectedAt: subDays(now, 3).toISOString(),
    notes: "Diambil langsung di kantor Kuningan",
    updatedAt: nowIso,
  });

  // Manasik Session & Announcement
  await opsRepo.saveManasik({
    id: "manasik-seed-1",
    departureId: dep1.id,
    title: {
      id: "Manasik Akbar & Pembekalan Perjalanan Umroh",
      en: "Grand Manasik & Umrah Travel Briefing",
    },
    mode: "hybrid",
    scheduledAt: subDays(new Date(dep1.departureDate), 14).toISOString(),
    location: {
      id: "Auditorium Menara TravelLab Lt. 5, Kuningan Jakarta & Zoom Live",
      en: "TravelLab Tower 5th Floor Auditorium, Kuningan Jakarta & Zoom Live",
    },
    meetingLink: "https://zoom.us/j/travellab-manasik",
    materials: [
      {
        title: {
          id: "Buku Saku Doa & Tata Cara Umroh (PDF)",
          en: "Pocket Umrah Prayer & Ritual Guide (PDF)",
        },
        url: "/id/manasik",
      },
      {
        title: {
          id: "Panduan Bagasi & Cuaca Makkah-Madinah",
          en: "Baggage & Makkah-Madinah Weather Guide",
        },
        url: "/id/manasik",
      },
    ],
    attendeeIds: ["jam-siti-1"],
    createdAt: subDays(now, 15).toISOString(),
  });

  await opsRepo.saveAnnouncement({
    id: "ann-seed-1",
    departureId: dep1.id,
    title: {
      id: "Pengingat Jadwal Manasik & Kelengkapan Paspor",
      en: "Reminder: Manasik Schedule & Passport Submission",
    },
    body: {
      id: "Assalamu'alaikum Bapak/Ibu jamaah. Mohon memastikan seluruh dokumen paspor sudah diunggah maksimal H-60 agar pengajuan e-visa berjalan lancar.",
      en: "Assalamu'alaikum dear pilgrims. Please ensure all passport scans are uploaded by D-60 so e-visa processing proceeds smoothly.",
    },
    authorName: "Ustadz Hasan Basri",
    createdAt: subDays(now, 2).toISOString(),
  });

  // Savings ledger for Bapak Ahmad
  await paymentsRepo.addSavingsEntry({
    id: "sav-seed-1",
    userId: "user-jamaah-1",
    amountIdr: 2500000,
    kind: "deposit",
    note: "Setoran Tabungan Umroh Bulan Oktober",
    createdAt: subDays(now, 45).toISOString(),
  });
  await paymentsRepo.addSavingsEntry({
    id: "sav-seed-2",
    userId: "user-jamaah-1",
    amountIdr: 2500000,
    kind: "deposit",
    note: "Setoran Tabungan Umroh Bulan November",
    createdAt: subDays(now, 15).toISOString(),
  });

  // Sample Leads
  await opsRepo.saveLead({
    id: "lead-seed-1",
    source: "calculator",
    name: "Rahmat Hidayat",
    email: "rahmat@example.com",
    phone: "6281577778888",
    packageSlug: "umroh-plus-turki-12-hari",
    message: "Tertarik cicilan 6 bulan untuk 4 orang sekeluarga.",
    status: "new",
    notes: "",
    createdAt: subDays(now, 1).toISOString(),
    updatedAt: subDays(now, 1).toISOString(),
  });
  await opsRepo.saveLead({
    id: "lead-seed-2",
    source: "corporate",
    name: "PT Sinar Amanah Group",
    email: "hrd@sinaramanah.co.id",
    phone: "6281122334455",
    packageSlug: "umroh-reguler-9-hari",
    message: "Rencana program reward Umroh karyawan teladan sebanyak 18 orang.",
    status: "qualified",
    assignedTo: "Rina Kartika",
    notes: "Sudah kirim penawaran diskon grup 10+ pax.",
    createdAt: subDays(now, 4).toISOString(),
    updatedAt: subDays(now, 2).toISOString(),
  });

  // Initial Audit entries
  await opsRepo.appendAudit({
    id: "audit-seed-1",
    actorId: "user-docs-1",
    actorName: "Dimas Pratama",
    actorRole: "documents",
    action: "document.approved",
    entityType: "document",
    entityId: "doc-ahmad-passport",
    before: { status: "uploaded" },
    after: { status: "approved" },
    note: "Paspor jelas dan masa berlaku sesuai syarat.",
    timestamp: subDays(now, 10).toISOString(),
  });
  await opsRepo.appendAudit({
    id: "audit-seed-2",
    actorId: "user-finance-1",
    actorName: "Yusuf Hidayat",
    actorRole: "finance",
    action: "payment.confirmed",
    entityType: "invoice",
    entityId: "inv-ahmad-inst-1",
    before: { status: "pending" },
    after: { status: "paid", amountIdr: 28166666 },
    note: "Pembayaran cicilan ke-1 terkonfirmasi via Xendit BSI VA.",
    timestamp: subDays(now, 12).toISOString(),
  });

  return {
    packages: SEED_PACKAGES.length,
    departures: departureCount,
    users: demoUsers.length,
  };
}
