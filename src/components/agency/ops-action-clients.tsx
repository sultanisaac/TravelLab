"use client";

import React, { useState } from "react";
import { Download, Send, CheckCircle2 } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import type { Departure } from "@/types/schemas";

export function DepartureStatusButton({
  departureId,
  currentStatus,
}: {
  departureId: string;
  currentStatus: Departure["status"];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    const next = currentStatus === "closed" ? "open" : "closed";
    await fetch("/api/agency/ops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_departure_status", departureId, status: next }),
    });
    setBusy(false);
    router.refresh();
  };

  return (
    <Button type="button" variant="outline" size="sm" disabled={busy} onClick={toggle}>
      {currentStatus === "closed" ? "Reopen Sales" : "Close Sales"}
    </Button>
  );
}

export function BookingOpsControls({
  bookingId,
  status,
  departures,
}: {
  bookingId: string;
  status: string;
  departures: Array<{ id: string; label: string }>;
}) {
  const router = useRouter();
  const [targetDep, setTargetDep] = useState("");
  const [busy, setBusy] = useState(false);

  const cancelBooking = async () => {
    setBusy(true);
    await fetch("/api/agency/ops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "cancel",
        bookingId,
        reason: "Cancelled by CS staff with policy calculation",
      }),
    });
    setBusy(false);
    router.refresh();
  };

  const transferBooking = async () => {
    if (!targetDep) return;
    setBusy(true);
    await fetch("/api/agency/ops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "transfer",
        bookingId,
        targetDepartureId: targetDep,
      }),
    });
    setBusy(false);
    router.refresh();
  };

  if (status === "cancelled") return null;

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-[#F0F2F7] pt-2">
      <Select value={targetDep} onChange={(e) => setTargetDep(e.target.value)} className="w-56">
        <option value="">Transfer to departure...</option>
        {departures.map((d) => (
          <option key={d.id} value={d.id}>
            {d.label}
          </option>
        ))}
      </Select>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!targetDep || busy}
        onClick={transferBooking}
      >
        Transfer
      </Button>
      <Button type="button" variant="danger" size="sm" disabled={busy} onClick={cancelBooking}>
        Cancel (Policy)
      </Button>
    </div>
  );
}

export function ManifestRoomForm({
  departureId,
  jamaahOptions,
}: {
  departureId: string;
  jamaahOptions: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [roomNo, setRoomNo] = useState("601");
  const [roomType, setRoomType] = useState<"quad" | "triple" | "double" | "single">("quad");
  const [genderPolicy, setGenderPolicy] = useState<"male" | "female" | "family">("family");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const saveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/agency/ops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_room",
        departureId,
        roomNo,
        roomType,
        genderPolicy,
        jamaahIds: selectedIds,
      }),
    });
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          type="button"
          variant="gold"
          size="sm"
          onClick={() => window.location.assign(`/api/exports/manifest/${departureId}`)}
          data-testid="export-manifest-btn"
        >
          <Download className="h-4 w-4" />
          <span>Export Flight Manifest (.xlsx)</span>
        </Button>
      </div>
      <form
        onSubmit={saveRoom}
        className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-5"
      >
        <h3 className="font-serif text-lg font-bold text-[#1D2D4A]">Assign Room</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            value={roomNo}
            onChange={(e) => setRoomNo(e.target.value)}
            placeholder="Room No."
            required
          />
          <Select value={roomType} onChange={(e) => setRoomType(e.target.value as typeof roomType)}>
            <option value="quad">Quad</option>
            <option value="triple">Triple</option>
            <option value="double">Double</option>
            <option value="single">Single</option>
          </Select>
          <Select
            value={genderPolicy}
            onChange={(e) => setGenderPolicy(e.target.value as typeof genderPolicy)}
          >
            <option value="family">Family (Mahram)</option>
            <option value="male">Male Only</option>
            <option value="female">Female Only</option>
          </Select>
        </div>
        <div className="flex flex-wrap gap-2">
          {jamaahOptions.map((j) => {
            const checked = selectedIds.includes(j.id);
            return (
              <label
                key={j.id}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDE3EF] bg-[#F7F8FC] px-3 py-1.5 text-xs"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setSelectedIds((prev) =>
                      checked ? prev.filter((x) => x !== j.id) : [...prev, j.id],
                    )
                  }
                />
                <span>{j.name}</span>
              </label>
            );
          })}
        </div>
        <Button type="submit" variant="default" size="sm">
          Save Room Assignment
        </Button>
      </form>
    </div>
  );
}

export function KitStatusSelect({ jamaahId, current }: { jamaahId: string; current: string }) {
  const router = useRouter();
  const [val, setVal] = useState(current);
  const update = async (next: string) => {
    setVal(next);
    await fetch("/api/agency/ops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_kit", jamaahId, status: next }),
    });
    router.refresh();
  };
  return (
    <Select value={val} onChange={(e) => update(e.target.value)} className="w-36">
      <option value="pending">pending</option>
      <option value="ready">ready</option>
      <option value="collected">collected</option>
    </Select>
  );
}

export function LeadStatusSelect({ leadId, current }: { leadId: string; current: string }) {
  const router = useRouter();
  const [val, setVal] = useState(current);
  const update = async (next: string) => {
    setVal(next);
    await fetch("/api/agency/ops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_lead", leadId, status: next }),
    });
    router.refresh();
  };
  return (
    <Select value={val} onChange={(e) => update(e.target.value)} className="w-36">
      <option value="new">new</option>
      <option value="contacted">contacted</option>
      <option value="qualified">qualified</option>
      <option value="converted">converted</option>
      <option value="lost">lost</option>
    </Select>
  );
}

export function AnnouncementBroadcastForm({ departureId }: { departureId: string }) {
  const locale = useLocale();
  const router = useRouter();
  const [titleId, setTitleId] = useState("");
  const [bodyId, setBodyId] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/agency/ops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "post_announcement",
        departureId,
        titleId,
        titleEn: titleId,
        bodyId,
        bodyEn: bodyId,
      }),
    });
    setTitleId("");
    setBodyId("");
    setSent(true);
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-[#DDE3EF] bg-white p-5">
      <h3 className="font-serif text-lg font-bold text-[#1D2D4A]">
        {locale === "en" ? "Broadcast Group Announcement" : "Kirim Pengumuman ke Rombongan"}
      </h3>
      <Input
        required
        placeholder="Judul pengumuman"
        value={titleId}
        onChange={(e) => setTitleId(e.target.value)}
      />
      <Input
        required
        placeholder="Isi pengumuman untuk jamaah..."
        value={bodyId}
        onChange={(e) => setBodyId(e.target.value)}
      />
      <Button type="submit" variant="gold" size="sm">
        <Send className="h-4 w-4" />
        <span>{locale === "en" ? "Send Broadcast" : "Kirim Pengumuman"}</span>
      </Button>
      {sent && (
        <span className="ml-3 inline-flex items-center gap-1 text-xs text-[#1E8449]">
          <CheckCircle2 className="h-3.5 w-3.5" /> Sent!
        </span>
      )}
    </form>
  );
}

export function ManasikCheckinButton({
  manasikId,
  jamaahId,
}: {
  manasikId: string;
  jamaahId: string;
}) {
  const router = useRouter();
  const checkin = async () => {
    await fetch("/api/agency/ops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "checkin_manasik", manasikId, jamaahId }),
    });
    router.refresh();
  };
  return (
    <Button type="button" variant="outline" size="sm" onClick={checkin}>
      Check-in QR
    </Button>
  );
}
