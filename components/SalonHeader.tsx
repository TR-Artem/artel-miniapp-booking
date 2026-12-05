"use client";

import Link from "next/link";
import { CalendarDays, ChevronDown } from "lucide-react";

export function SalonHeader({
  salonName,
  status,
  onSwitchSalon,
  switchDisabled,
}: {
  salonName: string;
  status: string;
  onSwitchSalon: () => void;
  switchDisabled: boolean;
}) {
  return (
    <header className="app-top animate-fade-up px-5 pb-4 pt-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-serif text-[34px] font-medium leading-none tracking-tight text-ink">Астра</h1>
          <button
            type="button"
            onClick={onSwitchSalon}
            disabled={switchDisabled}
            className="press mt-2.5 inline-flex items-center gap-1 text-[13px] font-medium text-stone-500 disabled:opacity-60"
          >
            {salonName}
            <ChevronDown size={14} />
          </button>
          <p className="mt-0.5 text-[13px] leading-snug text-ink">{status}</p>
        </div>
        <Link
          href="/me"
          aria-label="Мои записи"
          className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink"
        >
          <CalendarDays size={18} strokeWidth={1.8} />
        </Link>
      </div>
    </header>
  );
}
