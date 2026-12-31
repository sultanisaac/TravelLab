"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Lock,
  Tag,
  Users,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useCurrency } from "@/components/providers/app-providers";
import { PriceDisplay } from "@/components/shared/price-display";
import { SeatsLeftBar } from "@/components/marketing/seats-left-bar";
import { CountdownTimer } from "@/components/booking/countdown-timer";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form-controls";
import { Badge } from "@/components/ui/badge";
import { formatHijriDate, formatWibDate, isPassportValidForDeparture } from "@/lib/dates";
import { convertMoney, splitInstallments } from "@/lib/money";
import { getLocalizedText } from "@/lib/utils";
import type { Departure, Hold, Package, SeatCount } from "@/types/schemas";

const ADDON_OPTIONS = [
  {
    code: "wheelchair",
    label: { id: "Pendamping Kursi Roda", en: "Wheelchair Assistance" },
    priceIdr: 1500000,
  },
  {
    code: "premium_kit",
    label: { id: "Upgrade Kit Eksekutif", en: "Executive Kit Upgrade" },
    priceIdr: 850000,
  },
  {
    code: "insurance_plus",
    label: { id: "Asuransi Medis VIP", en: "VIP Medical Insurance" },
    priceIdr: 650000,
  },
  {
    code: "extra_night",
    label: { id: "1 Malam Hotel Transit Jakarta", en: "1 Extra Transit Night (Jakarta)" },
    priceIdr: 1200000,
  },
];

interface JamaahDraft {
  fullNamePassport: string;
  gender: "male" | "female";
  dateOfBirth: string;
  nik: string;
  passportNumber: string;
  passportExpiryDate: string;
  phone: string;
  relationToBooker: string;
  mahramName: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  clothingSize: "S" | "M" | "L" | "XL" | "XXL" | "XXXL";
  wheelchair: boolean;
  elderly: boolean;
  diet: string;
  medicalNotes: string;
}

function emptyJamaah(idx: number): JamaahDraft {
  return {
    fullNamePassport: "",
    gender: "male",
    dateOfBirth: "1985-05-15",
    nik: "",
    passportNumber: "",
    passportExpiryDate: "2030-01-01",
    phone: "",
    relationToBooker: idx === 0 ? "self" : "family",
    mahramName: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    clothingSize: "L",
    wheelchair: false,
    elderly: false,
    diet: "",
    medicalNotes: "",
  };
}

export function BookingWizard({
  pkg,
  departure,
  initialSeats,
  currentUser,
}: {
  pkg: Package;
  departure: Departure;
  initialSeats: SeatCount;
  currentUser: { id: string; name: string; email: string; phone: string } | null;
}) {
  const locale = useLocale();
  const t = useTranslations("booking");
  const tCommon = useTranslations("common");
  const tPkg = useTranslations("packages");
  const router = useRouter();
  const { fxRate } = useCurrency();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [seats, setSeats] = useState<SeatCount>(initialSeats);
  const [hold, setHold] = useState<Hold | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Waitlist state when full
  const [wlName, setWlName] = useState(currentUser?.name ?? "");
  const [wlEmail, setWlEmail] = useState(currentUser?.email ?? "");
  const [wlPhone, setWlPhone] = useState(currentUser?.phone ?? "");
  const [wlSeats, setWlSeats] = useState(1);
  const [wlDone, setWlDone] = useState(false);

  // Step 1: Rooms
  const [rooms, setRooms] = useState({
    quad: 1,
    triple: 0,
    double: 0,
    single: 0,
    childWithBed: 0,
    childNoBed: 0,
    infant: 0,
  });

  // Step 2: Jamaah list
  const [jamaahList, setJamaahList] = useState<JamaahDraft[]>([emptyJamaah(0)]);

  // Step 3: Addons & promo
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [promoCode, setPromoCode] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [promoDiscountBase, setPromoDiscountBase] = useState(0);
  const [promoMessage, setPromoMessage] = useState("");

  // Step 4: Account & Payment plan
  const [guestMode, setGuestMode] = useState<"register" | "login">("register");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestPassword, setGuestPassword] = useState("");
  const [loggedInUser, setLoggedInUser] = useState(currentUser);
  const [paymentPlan, setPaymentPlan] = useState<"dp_installment" | "full">("dp_installment");
  const [pdpConsent, setPdpConsent] = useState(false);
  const [termsConsent, setTermsConsent] = useState(false);

  const pricing = useMemo(
    () => ({ ...pkg.pricing, ...(departure.priceOverride ?? {}) }),
    [pkg.pricing, departure.priceOverride],
  );
  const totalSeats =
    rooms.quad + rooms.triple + rooms.double + rooms.single + rooms.childWithBed + rooms.childNoBed;

  const totals = useMemo(() => {
    const roomSub =
      rooms.quad * pricing.quad +
      rooms.triple * pricing.triple +
      rooms.double * pricing.double +
      rooms.single * (pricing.single ?? pricing.double) +
      rooms.childWithBed * pricing.childWithBed +
      rooms.childNoBed * pricing.childNoBed +
      rooms.infant * pricing.infant;

    const addonsSub = selectedAddons.reduce((sum, code) => {
      const a = ADDON_OPTIONS.find((x) => x.code === code);
      if (!a) return sum;
      return (
        sum + convertMoney(a.priceIdr, "IDR", pkg.baseCurrency, fxRate) * Math.max(1, totalSeats)
      );
    }, 0);

    const subtotal = roomSub + addonsSub;
    const groupDisc = totalSeats >= 10 ? Math.round(subtotal * 0.05) : 0;
    const fullDisc =
      paymentPlan === "full" && pkg.dpRule.fullPaymentDiscountPercent > 0
        ? Math.round((subtotal * pkg.dpRule.fullPaymentDiscountPercent) / 100)
        : 0;
    const total = Math.max(0, subtotal - promoDiscountBase - groupDisc - fullDisc);
    const rawDp =
      pkg.dpRule.mode === "fixed_per_pax"
        ? pkg.dpRule.amount * Math.max(1, totalSeats)
        : Math.round((total * pkg.dpRule.amount) / 100);
    const dp = paymentPlan === "full" ? total : Math.min(total, rawDp);
    const remaining = Math.max(0, total - dp);
    const installmentPreview =
      remaining > 0 ? splitInstallments(remaining, Math.min(6, pkg.dpRule.maxInstallments)) : [];
    return { subtotal, groupDisc, fullDisc, total, dp, remaining, installmentPreview };
  }, [rooms, pricing, selectedAddons, pkg, fxRate, totalSeats, paymentPlan, promoDiscountBase]);

  // Waitlist view when departure is full
  if (seats.available <= 0 && !hold) {
    const submitWaitlist = async (e: React.FormEvent) => {
      e.preventDefault();
      setLoading(true);
      await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departureId: departure.id,
          name: wlName,
          email: wlEmail,
          phone: wlPhone,
          seatsRequested: wlSeats,
        }),
      });
      setWlDone(true);
      setLoading(false);
    };

    return (
      <div className="mx-auto max-w-xl space-y-5 rounded-2xl border border-[#DDE3EF] bg-white p-6 sm:p-8">
        <Badge variant="danger">{tCommon("soldOut")}</Badge>
        <h1 className="font-serif text-2xl font-bold text-[#1D2D4A]">
          {getLocalizedText(pkg.title, locale)}
        </h1>
        <p className="text-sm text-[#64748B]">
          {formatWibDate(departure.departureDate, locale)} (
          {formatHijriDate(departure.departureDate, locale)})
        </p>
        {wlDone ? (
          <div className="flex items-center gap-2 rounded-xl bg-[#1E8449]/10 p-4 text-sm text-[#1E8449]">
            <CheckCircle2 className="h-5 w-5" />
            <span>
              {locale === "en"
                ? "You are on the priority waitlist! We will notify you immediately if seats open."
                : "Anda telah masuk daftar tunggu prioritas! Kami akan langsung memberi tahu jika kursi tersedia."}
            </span>
          </div>
        ) : (
          <form onSubmit={submitWaitlist} className="space-y-4">
            <h2 className="font-serif text-lg font-bold text-[#1D2D4A]">{t("joinWaitlist")}</h2>
            <div>
              <Label>{locale === "en" ? "Full Name" : "Nama Lengkap"}</Label>
              <Input required value={wlName} onChange={(e) => setWlName(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  required
                  value={wlEmail}
                  onChange={(e) => setWlEmail(e.target.value)}
                />
              </div>
              <div>
                <Label>WhatsApp</Label>
                <Input required value={wlPhone} onChange={(e) => setWlPhone(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>{locale === "en" ? "Seats Needed" : "Jumlah Kursi Dibutuhkan"}</Label>
              <Input
                type="number"
                min={1}
                max={10}
                value={wlSeats}
                onChange={(e) => setWlSeats(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
            <Button type="submit" variant="gold" className="w-full" disabled={loading}>
              {t("joinWaitlist")}
            </Button>
          </form>
        )}
      </div>
    );
  }

  const handleLockSeats = async () => {
    setError("");
    if (totalSeats < 1) {
      setError(locale === "en" ? "Select at least 1 pilgrim." : "Pilih minimal 1 jamaah.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/holds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ departureId: departure.id, roomCounts: rooms }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        hold?: Hold;
        seats?: SeatCount;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.hold) {
        setError(data.error || "Gagal mengunci kursi.");
        setLoading(false);
        return;
      }
      setHold(data.hold);
      if (data.seats) setSeats(data.seats);

      // Resize jamaah drafts to match totalSeats
      setJamaahList((prev) =>
        Array.from({ length: totalSeats }, (_, idx) => prev[idx] ?? emptyJamaah(idx)),
      );
      setStep(2);
    } catch {
      setError("Gagal mengunci kursi.");
    } finally {
      setLoading(false);
    }
  };

  const handleValidatePromo = async () => {
    setPromoMessage("");
    if (!promoCode.trim()) return;
    const res = await fetch("/api/promos/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: promoCode,
        departureId: departure.id,
        totalSeats,
        subtotalBase: totals.subtotal,
      }),
    });
    const data = (await res.json()) as { valid?: boolean; discountBase?: number; reason?: string };
    if (data.valid && data.discountBase) {
      setPromoDiscountBase(data.discountBase);
      setPromoMessage(locale === "en" ? "Promo code applied!" : "Kode promo berhasil diterapkan!");
    } else {
      setPromoDiscountBase(0);
      setPromoMessage(data.reason || "Kode tidak valid.");
    }
  };

  const handleInlineLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: guestEmail, password: guestPassword }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        user?: { id: string; name: string; email: string };
        error?: string;
      };
      if (!res.ok || !data.ok || !data.user) {
        setError(data.error || "Login gagal.");
      } else {
        setLoggedInUser({ ...data.user, phone: "" });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFinalizeBooking = async () => {
    setError("");
    if (!hold) {
      setError(t("holdExpired"));
      return;
    }
    if (!pdpConsent || !termsConsent) {
      setError(
        locale === "en"
          ? "Please accept both UU PDP consent and Terms & Cancellation Policy."
          : "Mohon centang persetujuan UU PDP dan Syarat & Ketentuan.",
      );
      return;
    }
    if (!loggedInUser && (!guestName || !guestEmail || !guestPhone || !guestPassword)) {
      setError(
        locale === "en"
          ? "Please complete your account details to continue."
          : "Mohon lengkapi data akun Anda untuk melanjutkan.",
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          holdId: hold.id,
          jamaahInputs: jamaahList,
          selectedAddonCodes: selectedAddons,
          promoCode: promoCode || undefined,
          referralCode: referralCode || undefined,
          paymentPlan,
          locale,
          pdpConsent,
          termsConsent,
          guestRegistration: loggedInUser
            ? undefined
            : {
                name: guestName,
                email: guestEmail,
                phone: guestPhone,
                password: guestPassword,
              },
        }),
      });
      const data = (await res.json()) as { ok?: boolean; bookingId?: string; error?: string };
      if (!res.ok || !data.ok || !data.bookingId) {
        setError(data.error || "Gagal memproses pemesanan.");
        setLoading(false);
        return;
      }
      router.push({ pathname: "/checkout/[bookingId]", params: { bookingId: data.bookingId } });
    } catch {
      setError("Gagal memproses pemesanan.");
      setLoading(false);
    }
  };

  const stepLabels = [t("step1"), t("step2"), t("step3"), t("step4")];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
      {/* Header + Hold Countdown */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DDE3EF] bg-white p-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <Calendar className="h-3.5 w-3.5 text-[#C8952A]" />
            <span>
              {formatWibDate(departure.departureDate, locale)} (
              {formatHijriDate(departure.departureDate, locale)})
            </span>
          </div>
          <h1 className="mt-1 font-serif text-2xl font-bold text-[#1D2D4A]">
            {getLocalizedText(pkg.title, locale)}
          </h1>
        </div>
        {hold && (
          <CountdownTimer
            expiresAtIso={hold.expiresAt}
            label={t("holdActive")}
            onExpire={() => setError(t("holdExpired"))}
          />
        )}
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-4 gap-2">
        {stepLabels.map((label, idx) => {
          const num = (idx + 1) as 1 | 2 | 3 | 4;
          const active = step === num;
          const done = step > num;
          return (
            <div
              key={label}
              className={`rounded-xl border px-3 py-2.5 text-center text-xs font-semibold transition-colors ${
                active
                  ? "border-[#C8952A] bg-[#1D2D4A] text-white"
                  : done
                    ? "border-[#1E8449]/30 bg-[#1E8449]/10 text-[#1E8449]"
                    : "border-[#DDE3EF] bg-white text-[#64748B]"
              }`}
            >
              <span className="mr-1.5">{num}.</span>
              <span className="hidden sm:inline">{label}</span>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-[#C0392B]/40 bg-[#C0392B]/10 px-4 py-3 text-sm text-[#C0392B]">
          {error}
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-3">
        {/* Main Step Area */}
        <div className="lg:col-span-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25 }}
              className="space-y-6 rounded-2xl border border-[#DDE3EF] bg-white p-6"
            >
              {step === 1 && (
                <>
                  <div className="space-y-2">
                    <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
                      {t("selectRooms")}
                    </h2>
                    <SeatsLeftBar
                      quota={seats.quota}
                      available={seats.available}
                      status={departure.status}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      { key: "quad" as const, label: tPkg("roomQuad"), price: pricing.quad },
                      { key: "triple" as const, label: tPkg("roomTriple"), price: pricing.triple },
                      { key: "double" as const, label: tPkg("roomDouble"), price: pricing.double },
                      {
                        key: "single" as const,
                        label: tPkg("roomSingle"),
                        price: pricing.single ?? pricing.double,
                      },
                      {
                        key: "childWithBed" as const,
                        label: locale === "en" ? "Child (with bed)" : "Anak (dengan kasur)",
                        price: pricing.childWithBed,
                      },
                      {
                        key: "childNoBed" as const,
                        label: locale === "en" ? "Child (no bed)" : "Anak (tanpa kasur)",
                        price: pricing.childNoBed,
                      },
                    ].map((item) => (
                      <div
                        key={item.key}
                        className="flex items-center justify-between rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] p-4"
                      >
                        <div>
                          <div className="text-sm font-semibold text-[#1D2D4A]">{item.label}</div>
                          <PriceDisplay
                            amount={item.price}
                            baseCurrency={pkg.baseCurrency}
                            className="text-sm text-[#C8952A]"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setRooms((r) => ({ ...r, [item.key]: Math.max(0, r[item.key] - 1) }))
                            }
                            className="h-9 w-9 cursor-pointer rounded-lg border border-[#DDE3EF] bg-white font-bold text-[#1D2D4A]"
                          >
                            -
                          </button>
                          <span
                            className="w-6 text-center font-bold tabular-nums"
                            data-testid={`room-count-${item.key}`}
                          >
                            {rooms[item.key]}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRooms((r) => ({
                                ...r,
                                [item.key]: Math.min(seats.available, r[item.key] + 1),
                              }))
                            }
                            data-testid={`room-plus-${item.key}`}
                            className="h-9 w-9 cursor-pointer rounded-lg border border-[#DDE3EF] bg-white font-bold text-[#1D2D4A]"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      type="button"
                      variant="gold"
                      size="lg"
                      onClick={handleLockSeats}
                      disabled={loading || totalSeats < 1}
                      data-testid="lock-seats-btn"
                    >
                      <Lock className="h-4 w-4" />
                      <span>{loading ? "..." : t("lockSeats")}</span>
                    </Button>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-[#1D2D4A]">
                    <Users className="h-5 w-5 text-[#C8952A]" />
                    <span>
                      {t("step2")} ({jamaahList.length})
                    </span>
                  </h2>
                  <div className="space-y-6">
                    {jamaahList.map((j, idx) => {
                      const passportTooShort =
                        j.passportExpiryDate &&
                        !isPassportValidForDeparture(
                          j.passportExpiryDate,
                          departure.departureDate,
                          pkg.minPassportValidityMonths,
                        );

                      const updateField = <K extends keyof JamaahDraft>(
                        key: K,
                        val: JamaahDraft[K],
                      ) => {
                        setJamaahList((list) =>
                          list.map((item, i) => (i === idx ? { ...item, [key]: val } : item)),
                        );
                      };

                      return (
                        <div
                          key={idx}
                          className="space-y-4 rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] p-5"
                        >
                          <div className="font-serif text-base font-bold text-[#1D2D4A]">
                            {locale === "en" ? `Pilgrim #${idx + 1}` : `Jamaah #${idx + 1}`}
                          </div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                              <Label>
                                {locale === "en"
                                  ? "Full Name (Exactly as in Passport)"
                                  : "Nama Lengkap (Sesuai Paspor)"}{" "}
                                *
                              </Label>
                              <Input
                                required
                                value={j.fullNamePassport}
                                onChange={(e) => updateField("fullNamePassport", e.target.value)}
                                data-testid={`jamaah-name-${idx}`}
                                placeholder="AHMAD FAUZI"
                              />
                            </div>
                            <div>
                              <Label>{locale === "en" ? "Gender" : "Jenis Kelamin"}</Label>
                              <Select
                                value={j.gender}
                                onChange={(e) =>
                                  updateField("gender", e.target.value as "male" | "female")
                                }
                              >
                                <option value="male">
                                  {locale === "en" ? "Male" : "Laki-laki"}
                                </option>
                                <option value="female">
                                  {locale === "en" ? "Female" : "Perempuan"}
                                </option>
                              </Select>
                            </div>
                            <div>
                              <Label>{locale === "en" ? "Date of Birth" : "Tanggal Lahir"}</Label>
                              <Input
                                type="date"
                                value={j.dateOfBirth}
                                onChange={(e) => updateField("dateOfBirth", e.target.value)}
                              />
                            </div>
                            <div>
                              <Label>NIK (KTP)</Label>
                              <Input
                                value={j.nik}
                                onChange={(e) => updateField("nik", e.target.value)}
                                placeholder="3174xxxxxxxxxxxx"
                              />
                            </div>
                            <div>
                              <Label>
                                {locale === "en" ? "WhatsApp / Phone" : "Nomor WhatsApp"}
                              </Label>
                              <Input
                                value={j.phone}
                                onChange={(e) => updateField("phone", e.target.value)}
                                placeholder="0812xxxxxxxx"
                              />
                            </div>
                            <div>
                              <Label>
                                {locale === "en"
                                  ? "Passport Number (if available)"
                                  : "Nomor Paspor (jika sudah ada)"}
                              </Label>
                              <Input
                                value={j.passportNumber}
                                onChange={(e) => updateField("passportNumber", e.target.value)}
                                placeholder="C1234567"
                              />
                            </div>
                            <div>
                              <Label>
                                {locale === "en" ? "Passport Expiry" : "Masa Berlaku Paspor"}
                              </Label>
                              <Input
                                type="date"
                                value={j.passportExpiryDate}
                                onChange={(e) => updateField("passportExpiryDate", e.target.value)}
                              />
                            </div>
                          </div>

                          {passportTooShort && (
                            <div className="flex items-start gap-2 rounded-xl bg-[#F59E0B]/15 p-3 text-xs text-[#92400E]">
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                              <span>
                                {t("passportWarning", { months: pkg.minPassportValidityMonths })}
                              </span>
                            </div>
                          )}

                          <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-[#1D2D4A]">
                            <label className="inline-flex cursor-pointer items-center gap-2">
                              <input
                                type="checkbox"
                                checked={j.wheelchair}
                                onChange={(e) => updateField("wheelchair", e.target.checked)}
                              />
                              <span>
                                {locale === "en" ? "Wheelchair assistance" : "Butuh kursi roda"}
                              </span>
                            </label>
                            <label className="inline-flex cursor-pointer items-center gap-2">
                              <input
                                type="checkbox"
                                checked={j.elderly}
                                onChange={(e) => updateField("elderly", e.target.checked)}
                              />
                              <span>
                                {locale === "en"
                                  ? "Senior / elderly care"
                                  : "Lansia (butuh pendampingan)"}
                              </span>
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between">
                    <Button type="button" variant="outline" onClick={() => setStep(1)}>
                      <ArrowLeft className="h-4 w-4" /> {tCommon("back")}
                    </Button>
                    <Button
                      type="button"
                      variant="gold"
                      data-testid="step2-next"
                      onClick={() => {
                        if (jamaahList.some((j) => j.fullNamePassport.trim().length < 2)) {
                          setError(
                            locale === "en"
                              ? "Enter every pilgrim's passport name."
                              : "Isi nama lengkap sesuai paspor untuk setiap jamaah.",
                          );
                          return;
                        }
                        setError("");
                        setStep(3);
                      }}
                    >
                      {tCommon("next")} <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">{t("step3")}</h2>
                  <div className="space-y-3">
                    {ADDON_OPTIONS.map((addon) => {
                      const checked = selectedAddons.includes(addon.code);
                      const unitBase = convertMoney(
                        addon.priceIdr,
                        "IDR",
                        pkg.baseCurrency,
                        fxRate,
                      );
                      return (
                        <label
                          key={addon.code}
                          className="flex cursor-pointer items-center justify-between rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] p-4"
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedAddons((prev) =>
                                  checked
                                    ? prev.filter((c) => c !== addon.code)
                                    : [...prev, addon.code],
                                )
                              }
                              className="h-4 w-4 accent-[#C8952A]"
                            />
                            <span className="text-sm font-semibold text-[#1D2D4A]">
                              {getLocalizedText(addon.label, locale)}
                            </span>
                          </div>
                          <PriceDisplay
                            amount={unitBase}
                            baseCurrency={pkg.baseCurrency}
                            className="text-sm text-[#1D2D4A]"
                          />
                        </label>
                      );
                    })}
                  </div>

                  {/* Promo & Referral */}
                  <div className="grid gap-4 pt-2 sm:grid-cols-2">
                    <div>
                      <Label>{locale === "en" ? "Promo Code" : "Kode Promo"}</Label>
                      <div className="flex gap-2">
                        <Input
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value)}
                          placeholder={t("promoPlaceholder")}
                        />
                        <Button type="button" variant="outline" onClick={handleValidatePromo}>
                          <Tag className="h-4 w-4" />
                          <span>{t("applyPromo")}</span>
                        </Button>
                      </div>
                      {promoMessage && (
                        <p className="mt-1 text-xs text-[#2E4A78]">{promoMessage}</p>
                      )}
                    </div>
                    <div>
                      <Label>
                        {locale === "en"
                          ? "Referral / Agent Code (Optional)"
                          : "Kode Referral / Mitra (Opsional)"}
                      </Label>
                      <Input
                        value={referralCode}
                        onChange={(e) => setReferralCode(e.target.value)}
                        placeholder="MITRA-01"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between">
                    <Button type="button" variant="outline" onClick={() => setStep(2)}>
                      <ArrowLeft className="h-4 w-4" /> {tCommon("back")}
                    </Button>
                    <Button
                      type="button"
                      variant="gold"
                      onClick={() => setStep(4)}
                      data-testid="step3-next"
                    >
                      {tCommon("next")} <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  {/* Account Section */}
                  <div className="space-y-4">
                    <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
                      {locale === "en"
                        ? "Account for Jamaah Portal"
                        : "Akun untuk Akses Portal Jamaah"}
                    </h2>
                    {loggedInUser ? (
                      <div className="rounded-xl border border-[#1E8449]/30 bg-[#1E8449]/10 p-4 text-sm text-[#1D2D4A]">
                        {locale === "en" ? "Signed in as" : "Masuk sebagai"}{" "}
                        <strong>{loggedInUser.name}</strong> ({loggedInUser.email})
                      </div>
                    ) : (
                      <div className="space-y-4 rounded-xl border border-[#DDE3EF] bg-[#F7F8FC] p-4">
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant={guestMode === "register" ? "default" : "outline"}
                            onClick={() => setGuestMode("register")}
                          >
                            {locale === "en" ? "Instant Guest Account" : "Daftar Akun Instan"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={guestMode === "login" ? "default" : "outline"}
                            onClick={() => setGuestMode("login")}
                          >
                            {locale === "en" ? "Already have an account" : "Sudah punya akun"}
                          </Button>
                        </div>

                        {guestMode === "register" ? (
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <Label>{locale === "en" ? "Booker Full Name" : "Nama Pemesan"}</Label>
                              <Input
                                value={guestName}
                                onChange={(e) => setGuestName(e.target.value)}
                                data-testid="guest-name"
                              />
                            </div>
                            <div>
                              <Label>WhatsApp</Label>
                              <Input
                                value={guestPhone}
                                onChange={(e) => setGuestPhone(e.target.value)}
                                data-testid="guest-phone"
                              />
                            </div>
                            <div>
                              <Label>Email</Label>
                              <Input
                                type="email"
                                value={guestEmail}
                                onChange={(e) => setGuestEmail(e.target.value)}
                                data-testid="guest-email"
                              />
                            </div>
                            <div>
                              <Label>
                                {locale === "en"
                                  ? "Create Password (8+ chars)"
                                  : "Buat Kata Sandi (min 8 karakter)"}
                              </Label>
                              <Input
                                type="password"
                                value={guestPassword}
                                onChange={(e) => setGuestPassword(e.target.value)}
                                data-testid="guest-password"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="grid items-end gap-3 sm:grid-cols-3">
                            <div>
                              <Label>Email</Label>
                              <Input
                                type="email"
                                value={guestEmail}
                                onChange={(e) => setGuestEmail(e.target.value)}
                              />
                            </div>
                            <div>
                              <Label>{locale === "en" ? "Password" : "Kata Sandi"}</Label>
                              <Input
                                type="password"
                                value={guestPassword}
                                onChange={(e) => setGuestPassword(e.target.value)}
                              />
                            </div>
                            <Button
                              type="button"
                              variant="default"
                              onClick={handleInlineLogin}
                              disabled={loading}
                            >
                              {locale === "en" ? "Sign In" : "Masuk"}
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Payment Plan */}
                  <div className="space-y-3">
                    <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
                      {locale === "en" ? "Payment Plan" : "Pilihan Pembayaran"}
                    </h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setPaymentPlan("dp_installment")}
                        className={`cursor-pointer rounded-xl border p-4 text-left ${
                          paymentPlan === "dp_installment"
                            ? "border-[#C8952A] bg-[#FDF8EF]"
                            : "border-[#DDE3EF] bg-white"
                        }`}
                      >
                        <div className="text-sm font-semibold text-[#1D2D4A]">{t("planDp")}</div>
                        <div className="mt-1 text-xs text-[#64748B]">
                          DP{" "}
                          <PriceDisplay
                            amount={totals.dp}
                            baseCurrency={pkg.baseCurrency}
                            className="text-xs text-[#C8952A]"
                          />
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentPlan("full")}
                        className={`cursor-pointer rounded-xl border p-4 text-left ${
                          paymentPlan === "full"
                            ? "border-[#C8952A] bg-[#FDF8EF]"
                            : "border-[#DDE3EF] bg-white"
                        }`}
                      >
                        <div className="text-sm font-semibold text-[#1D2D4A]">{t("planFull")}</div>
                        {pkg.dpRule.fullPaymentDiscountPercent > 0 && (
                          <div className="mt-1 text-xs text-[#1E8449]">
                            {locale === "en"
                              ? `Save ${pkg.dpRule.fullPaymentDiscountPercent}%`
                              : `Hemat ${pkg.dpRule.fullPaymentDiscountPercent}%`}
                          </div>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Consents (UU PDP + Terms) */}
                  <div className="space-y-3 border-t border-[#DDE3EF] pt-4 text-xs text-[#1A1A2E]">
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={pdpConsent}
                        onChange={(e) => setPdpConsent(e.target.checked)}
                        data-testid="consent-pdp"
                        className="mt-0.5 h-4 w-4 accent-[#C8952A]"
                      />
                      <span>{t("pdpConsent")}</span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={termsConsent}
                        onChange={(e) => setTermsConsent(e.target.checked)}
                        data-testid="consent-terms"
                        className="mt-0.5 h-4 w-4 accent-[#C8952A]"
                      />
                      <span>{t("termsConsent")}</span>
                    </label>
                  </div>

                  <div className="flex justify-between">
                    <Button type="button" variant="outline" onClick={() => setStep(3)}>
                      <ArrowLeft className="h-4 w-4" /> {tCommon("back")}
                    </Button>
                    <Button
                      type="button"
                      variant="gold"
                      size="lg"
                      onClick={handleFinalizeBooking}
                      disabled={loading}
                      data-testid="proceed-checkout-btn"
                    >
                      <span>{loading ? "..." : t("proceedCheckout")}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Price Summary Sidebar */}
        <aside className="sticky top-24 space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6 shadow-sm">
          <h3 className="font-serif text-lg font-bold text-[#1D2D4A]">
            {locale === "en" ? "Booking Summary" : "Ringkasan Biaya"}
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-[#64748B]">
              <span>{locale === "en" ? "Total Pilgrims" : "Jumlah Jamaah"}</span>
              <span className="font-semibold text-[#1D2D4A]">{totalSeats} pax</span>
            </div>
            <div className="flex justify-between text-[#64748B]">
              <span>Subtotal</span>
              <PriceDisplay
                amount={totals.subtotal}
                baseCurrency={pkg.baseCurrency}
                className="text-sm text-[#1D2D4A]"
              />
            </div>
            {totals.groupDisc > 0 && (
              <div className="flex justify-between text-[#1E8449]">
                <span>{locale === "en" ? "Group Discount (10+)" : "Diskon Grup (10+)"}</span>
                <span>
                  -
                  <PriceDisplay
                    amount={totals.groupDisc}
                    baseCurrency={pkg.baseCurrency}
                    className="text-sm"
                  />
                </span>
              </div>
            )}
            {promoDiscountBase > 0 && (
              <div className="flex justify-between text-[#1E8449]">
                <span>Promo ({promoCode.toUpperCase()})</span>
                <span>
                  -
                  <PriceDisplay
                    amount={promoDiscountBase}
                    baseCurrency={pkg.baseCurrency}
                    className="text-sm"
                  />
                </span>
              </div>
            )}
            {totals.fullDisc > 0 && (
              <div className="flex justify-between text-[#1E8449]">
                <span>{locale === "en" ? "Full Payment Discount" : "Diskon Pelunasan"}</span>
                <span>
                  -
                  <PriceDisplay
                    amount={totals.fullDisc}
                    baseCurrency={pkg.baseCurrency}
                    className="text-sm"
                  />
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#DDE3EF] pt-3 font-bold text-[#1D2D4A]">
              <span>Total</span>
              <PriceDisplay
                amount={totals.total}
                baseCurrency={pkg.baseCurrency}
                className="text-lg text-[#1D2D4A]"
              />
            </div>
            <div className="space-y-1 rounded-xl border border-[#E8B44A]/50 bg-[#FDF8EF] p-3">
              <div className="flex justify-between text-xs font-semibold text-[#1D2D4A]">
                <span>
                  {paymentPlan === "full"
                    ? locale === "en"
                      ? "Pay Now (Full)"
                      : "Bayar Lunas"
                    : "Bayar DP Sekarang"}
                </span>
                <PriceDisplay
                  amount={totals.dp}
                  baseCurrency={pkg.baseCurrency}
                  className="text-base text-[#C8952A]"
                />
              </div>
              {totals.installmentPreview.length > 0 && (
                <div className="text-[11px] text-[#64748B]">
                  {locale === "en"
                    ? `Followed by ${totals.installmentPreview.length} monthly installments until H-${departure.fullPaymentDeadlineDays}.`
                    : `Dilanjutkan ${totals.installmentPreview.length}x cicilan bulanan hingga H-${departure.fullPaymentDeadlineDays}.`}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
