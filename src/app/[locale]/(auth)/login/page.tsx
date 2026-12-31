import React from "react";
import { setRequestLocale } from "next-intl/server";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Prototype mode: show 1-click test accounts by default unless explicitly disabled via ENABLE_DEMO_LOGIN=false
  const showDemoCards = process.env.ENABLE_DEMO_LOGIN !== "false";

  return <LoginForm showDemoCards={showDemoCards} />;
}
