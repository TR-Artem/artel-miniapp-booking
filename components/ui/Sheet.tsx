"use client";

import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  closable = true,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  closable?: boolean;
}) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && closable) onClose();
    }
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, closable, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Закрыть"
        tabIndex={-1}
        onClick={closable ? onClose : undefined}
        className="animate-fade-in absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="animate-sheet-up relative w-full max-w-md overflow-hidden rounded-t-[28px] bg-white shadow-[0_-24px_60px_-20px_rgba(43,27,46,0.35)] sm:animate-sheet-center sm:rounded-[28px] sm:shadow-2xl"
      >
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden>
          <span className="h-1.5 w-10 rounded-full bg-stone-200" />
        </div>

        <header className="flex items-start justify-between gap-4 px-6 pb-2 pt-5">
          <div className="min-w-0">
            <h2 id={titleId} className="font-serif text-[21px] font-semibold leading-tight text-ink">
              {title}
            </h2>
            {description && (
              <p className="mt-1.5 text-sm leading-relaxed text-stone-500">{description}</p>
            )}
          </div>
          {closable && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="press flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-500 transition hover:bg-blush hover:text-brand-dark"
            >
              <X size={16} />
            </button>
          )}
        </header>

        <div className="px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-3">{children}</div>
      </section>
    </div>,
    document.body,
  );
}
