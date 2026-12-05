"use client";

import type { ReactNode } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { Sheet } from "./Sheet";

export function ConfirmSheet({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Не сейчас",
  destructive = false,
  loading = false,
  onConfirm,
  onClose,
  footnote,
}: {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  footnote?: ReactNode;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title} closable={!loading}>
      <div className="space-y-5">
        <div className="rounded-2xl bg-stone-50 p-4 text-sm leading-relaxed text-stone-600 ring-1 ring-stone-900/5">
          {description}
        </div>
        {destructive && (
          <div className="flex items-center gap-3 rounded-2xl bg-rose-50 p-3.5 text-sm text-rose-700 ring-1 ring-rose-200/60">
            <TriangleAlert size={18} className="shrink-0" />
            <div className="min-w-0 leading-snug">{footnote ?? "Отменённую запись нельзя вернуть обратно."}</div>
          </div>
        )}
        {!destructive && footnote && (
          <div className="rounded-2xl bg-blush p-3.5 text-sm text-brand-dark">{footnote}</div>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onClose} disabled={loading} className="btn-secondary h-12 w-full">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`press inline-flex h-12 items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-white transition disabled:opacity-60 ${
              destructive
                ? "bg-[#8d3b45]"
                : "bg-brand"
            }`}
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
