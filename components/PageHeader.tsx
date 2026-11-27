"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function PageHeader({
  title,
  subtitle,
  backHref,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
}) {
  return (
    <header className="flex items-center gap-3 px-5 pb-1 pt-4">
      {backHref && (
        <Link
          href={backHref}
          aria-label="Назад"
          className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-stone-600 shadow-[0_4px_12px_-6px_rgba(43,27,46,0.2)] ring-1 ring-rose-950/5"
        >
          <ArrowLeft size={18} />
        </Link>
      )}
      <div className="min-w-0">
        <h1 className="truncate font-serif text-[22px] font-semibold tracking-tight text-ink">
          {title}
        </h1>
        {subtitle && <p className="truncate text-sm text-stone-500">{subtitle}</p>}
      </div>
    </header>
  );
}
