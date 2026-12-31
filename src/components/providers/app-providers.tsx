"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { CURRENCY_COOKIE_NAME, type Currency } from "@/lib/money";

interface CurrencyContextValue {
  currency: Currency;
  fxRate: number;
  fxEffectiveAt: string;
  setCurrency: (next: Currency) => void;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "IDR",
  fxRate: 16300,
  fxEffectiveAt: "2026-12-01T00:00:00.000Z",
  setCurrency: () => {},
});

interface CompareContextValue {
  slugs: string[];
  addSlug: (slug: string) => void;
  removeSlug: (slug: string) => void;
  toggleSlug: (slug: string) => void;
  clearSlugs: () => void;
  hasSlug: (slug: string) => boolean;
}

const CompareContext = createContext<CompareContextValue>({
  slugs: [],
  addSlug: () => {},
  removeSlug: () => {},
  toggleSlug: () => {},
  clearSlugs: () => {},
  hasSlug: () => false,
});

const COMPARE_STORAGE_KEY = "tl_compare_slugs";

function setCookie(name: string, value: string) {
  const maxAge = 60 * 60 * 24 * 365;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function AppProviders({
  children,
  initialCurrency,
  fxRate,
  fxEffectiveAt,
}: {
  children: React.ReactNode;
  initialCurrency: Currency;
  fxRate: number;
  fxEffectiveAt: string;
}) {
  const [currency, setCurrencyState] = useState<Currency>(initialCurrency);
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COMPARE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setSlugs(parsed.filter((x): x is string => typeof x === "string").slice(0, 4));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistSlugs = useCallback((next: string[]) => {
    setSlugs(next);
    try {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const setCurrency = useCallback((next: Currency) => {
    setCurrencyState(next);
    setCookie(CURRENCY_COOKIE_NAME, next);
    // Also persist to user profile if signed in (best-effort)
    fetch("/api/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currency: next }),
    }).catch(() => {});
  }, []);

  const addSlug = useCallback(
    (slug: string) => {
      if (slugs.includes(slug) || slugs.length >= 4) return;
      persistSlugs([...slugs, slug]);
    },
    [slugs, persistSlugs],
  );

  const removeSlug = useCallback(
    (slug: string) => {
      persistSlugs(slugs.filter((s) => s !== slug));
    },
    [slugs, persistSlugs],
  );

  const toggleSlug = useCallback(
    (slug: string) => {
      if (slugs.includes(slug)) {
        persistSlugs(slugs.filter((s) => s !== slug));
      } else if (slugs.length < 4) {
        persistSlugs([...slugs, slug]);
      }
    },
    [slugs, persistSlugs],
  );

  const clearSlugs = useCallback(() => {
    persistSlugs([]);
  }, [persistSlugs]);

  const hasSlug = useCallback((slug: string) => slugs.includes(slug), [slugs]);

  return (
    <MotionConfig reducedMotion="user">
      <CurrencyContext.Provider value={{ currency, fxRate, fxEffectiveAt, setCurrency }}>
        <CompareContext.Provider
          value={{ slugs, addSlug, removeSlug, toggleSlug, clearSlugs, hasSlug }}
        >
          {children}
        </CompareContext.Provider>
      </CurrencyContext.Provider>
    </MotionConfig>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}

export function useCompare() {
  return useContext(CompareContext);
}
