import React from "react";
import { setRequestLocale } from "next-intl/server";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const showDemoCards =
    process.env.NODE_ENV !== "production" || process.env.ENABLE_DEMO_LOGIN === "true";

  return <LoginForm showDemoCards={showDemoCards} />;
}
