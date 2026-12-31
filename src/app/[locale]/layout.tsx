import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { AppProviders } from "@/components/providers/app-providers";
import { CURRENCY_COOKIE_NAME, type Currency } from "@/lib/money";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { paymentsRepo } from "@/server/repositories/payments.repo";

export const dynamic = "force-dynamic";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  await ensureSeeded();

  const [messages, cookieStore, fx] = await Promise.all([
    getMessages(),
    cookies(),
    paymentsRepo.getCurrentFx(),
  ]);

  const rawCurrency = cookieStore.get(CURRENCY_COOKIE_NAME)?.value;
  const initialCurrency: Currency =
    rawCurrency === "USD" || rawCurrency === "IDR" ? rawCurrency : locale === "en" ? "USD" : "IDR";

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <AppProviders
        initialCurrency={initialCurrency}
        fxRate={fx.rate}
        fxEffectiveAt={fx.effectiveAt}
      >
        {children}
      </AppProviders>
    </NextIntlClientProvider>
  );
}
