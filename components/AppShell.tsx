"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { CalendarDays, UserRound } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Запись", icon: CalendarDays, match: (path: string) => !path.startsWith("/me") },
  { href: "/me", label: "Мои записи", icon: UserRound, match: (path: string) => path.startsWith("/me") },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    const webApp = window.Telegram?.WebApp;
    if (!webApp) return;
    webApp.ready();
    webApp.expand();
    if (webApp.isVersionAtLeast?.("6.1")) {
      webApp.setHeaderColor?.("#f8fafc");
      webApp.setBackgroundColor?.("#eef2f7");
    }
  }, []);

  const hideNav = pathname === "/confirm";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-surface sm:my-6 sm:min-h-[calc(100dvh-3rem)] sm:overflow-hidden sm:rounded-[28px] sm:shadow-2xl sm:shadow-slate-900/10 sm:ring-1 sm:ring-slate-900/5">
      <main className="flex-1">{children}</main>

      {!hideNav && (
        <nav className="sticky bottom-0 z-40 border-t border-slate-200/70 bg-white/85 px-4 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2 backdrop-blur-xl">
          <ul className="grid grid-cols-2 gap-1">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold transition ${
                      active
                        ? "bg-emerald-50 text-emerald-700"
                        : "text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    <Icon size={20} strokeWidth={active ? 2.4 : 2} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
