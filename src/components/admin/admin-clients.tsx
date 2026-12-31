"use client";

import React, { useState } from "react";
import { Save, Database, RefreshCw, Plus } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form-controls";
import type { BusinessSettings, Package } from "@/types/schemas";

async function runAdminAction(action: string, payload: Record<string, unknown> = {}) {
  const res = await fetch("/api/admin/actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload }),
  });
  return res.json();
}

export function FxRateForm({ currentRate }: { currentRate: number }) {
  const router = useRouter();
  const [rate, setRate] = useState(String(currentRate));
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = (await runAdminAction("set_fx", { rate: Number(rate), note })) as { ok?: boolean };
    if (res.ok) {
      setMsg("Exchange rate updated!");
      setNote("");
      router.refresh();
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6">
      <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">Update USD to IDR Rate</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label>1 USD = IDR</Label>
          <Input
            type="number"
            min={1000}
            required
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
        </div>
        <div>
          <Label>Note</Label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Kurs BI harian"
          />
        </div>
      </div>
      <Button type="submit" variant="gold" size="sm">
        <Save className="h-4 w-4" /> Save Exchange Rate
      </Button>
      {msg && <span className="ml-3 text-xs text-[#1E8449]">{msg}</span>}
    </form>
  );
}

export function PackagePriceRow({ pkg }: { pkg: Package }) {
  const router = useRouter();
  const [quad, setQuad] = useState(String(pkg.pricing.quad));
  const [saved, setSaved] = useState(false);

  const save = async () => {
    await runAdminAction("update_package_price", {
      packageId: pkg.id,
      quad: Number(quad),
      triple: pkg.pricing.triple,
      double: pkg.pricing.double,
    });
    setSaved(true);
    router.refresh();
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE3EF] bg-white p-4">
      <div>
        <div className="font-serif font-bold text-[#1D2D4A]">{pkg.title.id}</div>
        <div className="text-xs text-[#64748B]">
          {pkg.slug} · {pkg.category} · Base {pkg.baseCurrency}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Input
          type="number"
          value={quad}
          onChange={(e) => setQuad(e.target.value)}
          className="w-36"
          aria-label={`Quad price for ${pkg.slug}`}
        />
        <Button type="button" variant="outline" size="sm" onClick={save}>
          {saved ? "Saved" : "Update Quad"}
        </Button>
      </div>
    </div>
  );
}

export function CreateDepartureForm({ packages }: { packages: Package[] }) {
  const router = useRouter();
  const [packageId, setPackageId] = useState(packages[0]?.id ?? "");
  const [departureDate, setDepartureDate] = useState("2027-08-15");
  const [quota, setQuota] = useState("45");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAdminAction("create_departure", { packageId, departureDate, quota: Number(quota) });
    router.refresh();
  };

  return (
    <form
      onSubmit={submit}
      className="grid items-end gap-3 rounded-2xl border border-[#DDE3EF] bg-white p-6 sm:grid-cols-4"
    >
      <div className="sm:col-span-2">
        <Label>Package</Label>
        <Select value={packageId} onChange={(e) => setPackageId(e.target.value)}>
          {packages.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title.id}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label>Departure Date</Label>
        <Input
          type="date"
          value={departureDate}
          onChange={(e) => setDepartureDate(e.target.value)}
        />
      </div>
      <div className="flex gap-2">
        <Input
          type="number"
          min={5}
          value={quota}
          onChange={(e) => setQuota(e.target.value)}
          className="w-20"
        />
        <Button type="submit" variant="gold" size="sm" className="flex-1">
          <Plus className="h-4 w-4" /> Add
        </Button>
      </div>
    </form>
  );
}

export function CreatePromoForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [type, setType] = useState<"fixed_idr" | "percent">("fixed_idr");
  const [value, setValue] = useState("1000000");
  const [descId, setDescId] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAdminAction("create_promo", { code, type, value: Number(value), descId });
    setCode("");
    setDescId("");
    router.refresh();
  };

  return (
    <form
      onSubmit={submit}
      className="grid items-end gap-3 rounded-2xl border border-[#DDE3EF] bg-white p-5 sm:grid-cols-4"
    >
      <div>
        <Label>Code</Label>
        <Input
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="RAMADHAN27"
        />
      </div>
      <div>
        <Label>Type</Label>
        <Select value={type} onChange={(e) => setType(e.target.value as "fixed_idr" | "percent")}>
          <option value="fixed_idr">Fixed IDR</option>
          <option value="percent">Percent (%)</option>
        </Select>
      </div>
      <div>
        <Label>Value</Label>
        <Input type="number" required value={value} onChange={(e) => setValue(e.target.value)} />
      </div>
      <Button type="submit" variant="gold" size="sm">
        Create Promo
      </Button>
    </form>
  );
}

export function CreateStaffForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("cs");
  const [password, setPassword] = useState("TravelLabStaff123!");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAdminAction("create_staff", { name, email, role, password });
    setName("");
    setEmail("");
    router.refresh();
  };

  return (
    <form
      onSubmit={submit}
      className="grid items-end gap-3 rounded-2xl border border-[#DDE3EF] bg-white p-5 sm:grid-cols-5"
    >
      <div>
        <Label>Name</Label>
        <Input required value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <Label>Email</Label>
        <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <Label>Role</Label>
        <Select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="cs">cs</option>
          <option value="documents">documents</option>
          <option value="finance">finance</option>
          <option value="tour_leader">tour_leader</option>
          <option value="admin">admin</option>
        </Select>
      </div>
      <div>
        <Label>Temp Password</Label>
        <Input required value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <Button type="submit" variant="gold" size="sm">
        Create Staff
      </Button>
    </form>
  );
}

export function SettingsForm({ settings }: { settings: BusinessSettings }) {
  const router = useRouter();
  const [ppiuNumber, setPpiu] = useState(settings.ppiuNumber);
  const [pihkNumber, setPihk] = useState(settings.pihkNumber);
  const [whatsappNumber, setWa] = useState(settings.whatsappNumber);
  const [holdDurationMinutes, setHold] = useState(String(settings.holdDurationMinutes));
  const [announcementId, setAnnId] = useState(settings.announcementBar.id);
  const [announcementEn, setAnnEn] = useState(settings.announcementBar.en);
  const [msg, setMsg] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAdminAction("update_settings", {
      ppiuNumber,
      pihkNumber,
      whatsappNumber,
      holdDurationMinutes: Number(holdDurationMinutes),
      announcementId,
      announcementEn,
    });
    setMsg("Settings saved!");
    router.refresh();
  };

  const reseed = async () => {
    await runAdminAction("reseed_demo");
    setMsg("Demo data reseeded!");
    router.refresh();
  };

  return (
    <form onSubmit={save} className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>PPIU License Number</Label>
          <Input value={ppiuNumber} onChange={(e) => setPpiu(e.target.value)} />
        </div>
        <div>
          <Label>PIHK License Number</Label>
          <Input value={pihkNumber} onChange={(e) => setPihk(e.target.value)} />
        </div>
        <div>
          <Label>WhatsApp Number</Label>
          <Input value={whatsappNumber} onChange={(e) => setWa(e.target.value)} />
        </div>
        <div>
          <Label>Seat Hold Duration (Minutes)</Label>
          <Input
            type="number"
            min={5}
            max={60}
            value={holdDurationMinutes}
            onChange={(e) => setHold(e.target.value)}
          />
        </div>
        <div>
          <Label>Announcement Bar (ID)</Label>
          <Input value={announcementId} onChange={(e) => setAnnId(e.target.value)} />
        </div>
        <div>
          <Label>Announcement Bar (EN)</Label>
          <Input value={announcementEn} onChange={(e) => setAnnEn(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button type="submit" variant="gold">
          <Save className="h-4 w-4" /> Save Business Settings
        </Button>
        <Button type="button" variant="outline" onClick={reseed}>
          <RefreshCw className="h-4 w-4" /> Reset / Reseed Demo Data
        </Button>
        {msg && <span className="text-xs text-[#1E8449]">{msg}</span>}
      </div>
    </form>
  );
}

export function BackupTriggerButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    await runAdminAction("trigger_backup");
    setBusy(false);
    router.refresh();
  };

  return (
    <Button
      type="button"
      variant="gold"
      onClick={run}
      disabled={busy}
      data-testid="trigger-backup-btn"
    >
      <Database className="h-4 w-4" />
      <span>{busy ? "Creating Backup..." : "Backup Now"}</span>
    </Button>
  );
}
