"use client";

import React, { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export function CountdownTimer({
  expiresAtIso,
  onExpire,
  label,
}: {
  expiresAtIso: string;
  onExpire?: () => void;
  label: string;
}) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    Math.max(0, Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000)),
  );

  useEffect(() => {
    const tick = () => {
      const rem = Math.max(0, Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0 && onExpire) onExpire();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAtIso, onExpire]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const isWarning = secondsLeft > 0 && secondsLeft <= 120;
  const isExpired = secondsLeft === 0;
  const pct = Math.min(100, Math.max(0, (secondsLeft / 900) * 100));
  const circumference = 2 * Math.PI * 16;

  return (
    <div
      data-testid="hold-countdown"
      className={cn(
        "flex items-center gap-3 rounded-2xl border px-4 py-2.5 text-sm font-semibold",
        isExpired
          ? "border-[#C0392B]/40 bg-[#C0392B]/10 text-[#C0392B]"
          : isWarning
            ? "border-[#F59E0B] bg-[#F59E0B]/15 text-[#92400E]"
            : "border-[#C8952A]/40 bg-[#FDF8EF] text-[#1D2D4A]",
      )}
    >
      <div className="relative h-9 w-9 shrink-0">
        <svg className="h-9 w-9 -rotate-90" viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="16" stroke="#DDE3EF" strokeWidth="3.5" fill="none" />
          <circle
            cx="20"
            cy="20"
            r="16"
            stroke={isExpired ? "#C0392B" : isWarning ? "#F59E0B" : "#C8952A"}
            strokeWidth="3.5"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - pct / 100)}
            strokeLinecap="round"
          />
        </svg>
        <Clock className="absolute inset-0 m-auto h-3.5 w-3.5" />
      </div>
      <div>
        <div className="text-[11px] font-medium opacity-80">{label}</div>
        <div className="text-base font-bold tabular-nums">
          {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
        </div>
      </div>
    </div>
  );
}
