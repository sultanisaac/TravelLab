import React from "react";
import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session-read";
import { usersRepo } from "@/server/repositories/users.repo";
import { ProfileClient } from "@/components/portal/profile-client";

export default async function PortalProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = (await getSessionUser())!;
  const sessions = await usersRepo.listUserSessions(user.id);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#1D2D4A] sm:text-3xl">
        {locale === "en" ? "Profile & Privacy Settings" : "Profil & Pengaturan Privasi"}
      </h1>
      <ProfileClient
        user={{
          name: user.name,
          email: user.email,
          phone: user.phone,
          deletionRequestedAt: user.deletionRequestedAt,
        }}
        sessionCount={sessions.length}
      />
    </div>
  );
}
