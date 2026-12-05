"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Info } from "lucide-react";

type Tone = "success" | "error" | "info";
type ToastItem = { id: number; message: string; tone: Tone };

const ToastContext = createContext<((message: string, tone?: Tone) => void) | null>(null);

const TONE_STYLES: Record<Tone, { icon: typeof CircleCheck; wrap: string; iconClass: string }> = {
  success: { icon: CircleCheck, wrap: "bg-[#1c1612] text-[#f6f1ea]", iconClass: "text-[#e2c9a0]" },
  error: { icon: CircleAlert, wrap: "bg-[#8d3b45] text-white", iconClass: "text-white" },
  info: { icon: Info, wrap: "bg-[#1c1612] text-[#f6f1ea]", iconClass: "text-[#e2c9a0]" },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const notify = useCallback((message: string, tone: Tone = "info") => {
    const id = nextId.current++;
    setItems((current) => [...current.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setItems((current) => current.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const value = useMemo(() => notify, [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-3 z-[70] flex flex-col items-center gap-2 px-4"
      >
        {items.map((item) => {
          const style = TONE_STYLES[item.tone];
          const Icon = style.icon;
          return (
            <div
              key={item.id}
              role="status"
              className={`animate-toast-in pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-[0_16px_36px_-12px_rgba(43,27,46,0.45)] ${style.wrap}`}
            >
              <Icon size={18} className={`shrink-0 ${style.iconClass}`} />
              <span className="leading-snug">{item.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
