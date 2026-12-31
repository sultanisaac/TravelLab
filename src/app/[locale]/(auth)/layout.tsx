import React from "react";
import { setRequestLocale } from "next-intl/server";
import { Navbar } from "@/components/marketing/navbar";
import { getSessionUser } from "@/server/auth/session-read";

export default async function AuthLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getSessionUser();

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FC]">
      <Navbar user={user ? { id: user.id, name: user.name, role: user.role } : null} />
      <main className="flex flex-1 items-center justify-center px-4 py-12">{children}</main>
    </div>
  );
}
