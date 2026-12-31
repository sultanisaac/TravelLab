"use client";

import React, { useState } from "react";
import { UserPlus, Save } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form-controls";

export interface MaskedJamaah {
  id: string;
  fullNamePassport: string;
  gender: "male" | "female";
  dateOfBirth: string;
  nikMasked: string;
  passportMasked: string;
  passportExpiryDate?: string;
  phone: string;
  relationToBooker: string;
  clothingSize: "S" | "M" | "L" | "XL" | "XXL" | "XXXL";
  wheelchair: boolean;
  elderly: boolean;
  roomNumber?: string;
}

export function TravelersClient({ travelers }: { travelers: MaskedJamaah[] }) {
  const locale = useLocale();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [dob, setDob] = useState("1990-01-01");
  const [nik, setNik] = useState("");
  const [passport, setPassport] = useState("");
  const [expiry, setExpiry] = useState("2030-01-01");
  const [phone, setPhone] = useState("");
  const [relation, setRelation] = useState("family");
  const [size, setSize] = useState<"S" | "M" | "L" | "XL" | "XXL" | "XXXL">("L");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/portal/travelers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullNamePassport: name,
        gender,
        dateOfBirth: dob,
        nik,
        passportNumber: passport,
        passportExpiryDate: expiry,
        phone,
        relationToBooker: relation,
        clothingSize: size,
      }),
    });
    if (res.ok) {
      setAdding(false);
      setName("");
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button type="button" variant="gold" size="sm" onClick={() => setAdding((v) => !v)}>
          <UserPlus className="h-4 w-4" />
          <span>{locale === "en" ? "Add Family Member" : "Tambah Anggota Keluarga"}</span>
        </Button>
      </div>

      {adding && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6"
        >
          <h2 className="font-serif text-lg font-bold text-[#1D2D4A]">
            {locale === "en" ? "New Pilgrim Profile" : "Data Jamaah Baru"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>{locale === "en" ? "Full Name (As in Passport)" : "Nama Sesuai Paspor"}</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label>{locale === "en" ? "Gender" : "Jenis Kelamin"}</Label>
              <Select
                value={gender}
                onChange={(e) => setGender(e.target.value as "male" | "female")}
              >
                <option value="male">{locale === "en" ? "Male" : "Laki-laki"}</option>
                <option value="female">{locale === "en" ? "Female" : "Perempuan"}</option>
              </Select>
            </div>
            <div>
              <Label>{locale === "en" ? "Date of Birth" : "Tanggal Lahir"}</Label>
              <Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
            </div>
            <div>
              <Label>NIK (AES-256 Encrypted)</Label>
              <Input value={nik} onChange={(e) => setNik(e.target.value)} />
            </div>
            <div>
              <Label>{locale === "en" ? "Passport Number" : "Nomor Paspor"}</Label>
              <Input value={passport} onChange={(e) => setPassport(e.target.value)} />
            </div>
            <div>
              <Label>{locale === "en" ? "Passport Expiry" : "Berlaku Paspor"}</Label>
              <Input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
            </div>
            <div>
              <Label>WhatsApp</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <Label>{locale === "en" ? "Relation / Mahram" : "Hubungan Keluarga"}</Label>
              <Input value={relation} onChange={(e) => setRelation(e.target.value)} />
            </div>
            <div>
              <Label>{locale === "en" ? "Kit Clothing Size" : "Ukuran Seragam"}</Label>
              <Select
                value={size}
                onChange={(e) => setSize(e.target.value as MaskedJamaah["clothingSize"])}
              >
                {(["S", "M", "L", "XL", "XXL", "XXXL"] as const).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <Button type="submit" variant="gold" size="sm">
            <Save className="h-4 w-4" />
            <span>{locale === "en" ? "Save Pilgrim" : "Simpan Data Jamaah"}</span>
          </Button>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {travelers.map((t) => (
          <div
            key={t.id}
            className="space-y-2.5 rounded-2xl border border-[#DDE3EF] bg-white p-5 text-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-[#1D2D4A]">{t.fullNamePassport}</h3>
              <Badge variant="goldPale">{t.relationToBooker}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-[#64748B]">
              <div>
                NIK: <span className="font-mono text-[#1D2D4A]">{t.nikMasked || "-"}</span>
              </div>
              <div>
                Paspor: <span className="font-mono text-[#1D2D4A]">{t.passportMasked || "-"}</span>
              </div>
              <div>
                DOB: <span className="text-[#1D2D4A]">{t.dateOfBirth}</span>
              </div>
              <div>
                Exp: <span className="text-[#1D2D4A]">{t.passportExpiryDate || "-"}</span>
              </div>
              <div>
                Size: <span className="text-[#1D2D4A]">{t.clothingSize}</span>
              </div>
              <div>
                Room: <span className="text-[#1D2D4A]">{t.roomNumber || "TBA"}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
