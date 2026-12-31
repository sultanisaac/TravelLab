import React from "react";
import { setRequestLocale } from "next-intl/server";
import { usersRepo } from "@/server/repositories/users.repo";
import { CreateStaffForm } from "@/components/admin/admin-clients";
import { Badge } from "@/components/ui/badge";

export default async function AdminStaffPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const users = await usersRepo.listAllUsers();
  const staff = users.filter((u) => u.role !== "jamaah");

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Staff Accounts & Roles" : "Akun Staf & Hak Akses"}
      </h1>
      <CreateStaffForm />
      <div className="space-y-2.5">
        {staff.map((u) => (
          <div
            key={u.id}
            className="flex items-center justify-between rounded-xl border border-[#DDE3EF] bg-white p-4 text-sm"
          >
            <div>
              <div className="font-semibold text-[#1D2D4A]">{u.name}</div>
              <div className="text-xs text-[#64748B]">
                {u.email} · {u.phone}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="goldPale">{u.role}</Badge>
              <Badge variant={u.active ? "success" : "danger"}>
                {u.active ? "Active" : "Disabled"}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
