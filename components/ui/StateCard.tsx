import type { ReactNode } from "react";
import { CalendarX, CircleAlert, SearchX, WifiOff, type LucideIcon } from "lucide-react";

const ICONS = {
  empty: SearchX,
  calendar: CalendarX,
  error: CircleAlert,
  offline: WifiOff,
} satisfies Record<string, LucideIcon>;

export function StateCard({
  kind = "empty",
  title,
  text,
  action,
  compact = false,
}: {
  kind?: keyof typeof ICONS;
  title: string;
  text?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}) {
  const Icon = ICONS[kind];
  const tone = kind === "error" || kind === "offline" ? "text-danger bg-danger-soft" : "text-brand-dark bg-blush";

  return (
    <div className={`animate-scale-in flex flex-col items-center text-center ${compact ? "py-4" : "py-8"}`}>
      <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${tone}`}>
        <Icon size={24} strokeWidth={1.8} />
      </span>
      <p className="mt-4 font-serif text-[18px] font-semibold text-ink">{title}</p>
      {text && <p className="mt-1.5 max-w-[17rem] text-sm leading-relaxed text-stone-500">{text}</p>}
      {action && <div className="mt-5 w-full max-w-[16rem]">{action}</div>}
    </div>
  );
}
