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
    <header className="flex items-center gap-3 px-5 pb-2 pt-5">
      {backHref && (
        <Link
          href={backHref}
          aria-label="Назад"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-slate-600 ring-1 ring-slate-900/5 transition active:scale-95"
        >
          <ArrowLeft size={20} />
        </Link>
      )}
      <div className="min-w-0">
        <h1 className="truncate text-xl font-bold tracking-tight text-ink">
          {title}
        </h1>
        {subtitle && (
          <p className="truncate text-sm text-slate-500">{subtitle}</p>
        )}
      </div>
    </header>
  );
}
