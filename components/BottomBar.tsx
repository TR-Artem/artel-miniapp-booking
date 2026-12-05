"use client";

import { ArrowRight } from "lucide-react";

export function BottomBar({
  label,
  price,
  onClick,
}: {
  label: string;
  price: string;
  onClick: () => void;
}) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30">
      <div className="pointer-events-auto mx-auto max-w-md px-5">
        <button
          type="button"
          onClick={onClick}
          className="press animate-fade-up flex h-14 w-full items-center justify-between rounded-lg bg-ink px-5 text-surface"
        >
          <span className="text-[15px] font-semibold tracking-tight">{label}</span>
          <span className="flex items-center gap-2 text-[15px] font-semibold tabular-nums">
            {price}
            <ArrowRight size={17} />
          </span>
        </button>
      </div>
    </div>
  );
}
