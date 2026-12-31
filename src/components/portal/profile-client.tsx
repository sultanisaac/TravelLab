"use client";

import React, { useState } from "react";
import { Download, KeyRound, LogOut, ShieldAlert } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form-controls";

export function ProfileClient({
  user,
  sessionCount,
}: {
  user: { name: string; email: string; phone: string; deletionRequestedAt?: string };
  sessionCount: number;
}) {
  const locale = useLocale();
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [delRequested, setDelRequested] = useState(Boolean(user.deletionRequestedAt));

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg("");
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    setPwMsg(
      data.ok
        ? locale === "en"
          ? "Password updated successfully."
          : "Kata sandi berhasil diperbarui."
        : data.error || "Failed",
    );
    if (data.ok) {
      setCurrentPassword("");
      setNewPassword("");
    }
  };

  const logoutAll = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allDevices: true }),
    });
    router.push("/login");
    router.refresh();
  };

  const requestDeletion = async () => {
    const res = await fetch("/api/portal/delete-request", { method: "POST" });
    if (res.ok) setDelRequested(true);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Account & Password */}
      <div className="space-y-5 rounded-2xl border border-[#DDE3EF] bg-white p-6">
        <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
          {locale === "en" ? "Account & Security" : "Akun & Keamanan"}
        </h2>
        <div className="space-y-1 text-sm">
          <div>
            <strong>{user.name}</strong>
          </div>
          <div className="text-[#64748B]">
            {user.email} · {user.phone}
          </div>
          <div className="text-xs text-[#2E4A78]">
            {locale === "en"
              ? `Active devices/sessions: ${sessionCount}`
              : `Perangkat / sesi aktif: ${sessionCount}`}
          </div>
        </div>

        <form onSubmit={changePassword} className="space-y-3 border-t border-[#DDE3EF] pt-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1D2D4A]">
            <KeyRound className="h-4 w-4 text-[#C8952A]" />
            <span>{locale === "en" ? "Change Password" : "Ubah Kata Sandi"}</span>
          </div>
          <div>
            <Label>{locale === "en" ? "Current Password" : "Kata Sandi Saat Ini"}</Label>
            <Input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div>
            <Label>{locale === "en" ? "New Password" : "Kata Sandi Baru"}</Label>
            <Input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          {pwMsg && <p className="text-xs text-[#2E4A78]">{pwMsg}</p>}
          <Button type="submit" variant="default" size="sm">
            {locale === "en" ? "Update Password" : "Simpan Kata Sandi"}
          </Button>
        </form>

        <div className="border-t border-[#DDE3EF] pt-4">
          <Button type="button" variant="outline" size="sm" onClick={logoutAll}>
            <LogOut className="h-4 w-4" />
            <span>{locale === "en" ? "Log Out All Devices" : "Keluar dari Semua Perangkat"}</span>
          </Button>
        </div>
      </div>

      {/* UU PDP Data Rights */}
      <div className="space-y-4 rounded-2xl border border-[#DDE3EF] bg-white p-6">
        <h2 className="font-serif text-xl font-bold text-[#1D2D4A]">
          {locale === "en"
            ? "Personal Data Rights (UU PDP)"
            : "Hak Data Pribadi (UU PDP No. 27/2022)"}
        </h2>
        <p className="text-sm leading-relaxed text-[#64748B]">
          {locale === "en"
            ? "You can export all your personal, pilgrim, booking, and payment records in portable JSON format, or submit a formal data deletion request."
            : "Anda dapat mengunduh seluruh salinan data pribadi, jamaah, pesanan, dan pembayaran dalam format JSON, atau mengajukan permintaan penghapusan data."}
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <Button
            type="button"
            variant="gold"
            data-testid="pdp-export-btn"
            onClick={() => window.location.assign("/api/portal/export-data")}
          >
            <Download className="h-4 w-4" />
            <span>{locale === "en" ? "Export My Data (JSON)" : "Ekspor Data Saya (JSON)"}</span>
          </Button>

          <Button type="button" variant="danger" disabled={delRequested} onClick={requestDeletion}>
            <ShieldAlert className="h-4 w-4" />
            <span>
              {delRequested
                ? locale === "en"
                  ? "Deletion Request Submitted"
                  : "Permintaan Hapus Diajukan"
                : locale === "en"
                  ? "Request Account Deletion"
                  : "Ajukan Penghapusan Data"}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}
