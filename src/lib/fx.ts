import type { FxRate } from "@/types/schemas";
import { DEFAULT_FX_RATE } from "@/lib/money";

export const FALLBACK_FX: FxRate = {
  rate: DEFAULT_FX_RATE,
  effectiveAt: "2026-12-01T00:00:00.000Z",
  setBy: "system",
  note: "Default TravelLab exchange rate",
};
