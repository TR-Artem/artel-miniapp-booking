"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { CalendarDays, UserRound } from "lucide-react";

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
  const bookingActive = pathname !== "/me";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-hidden bg-surface sm:my-6 sm:min-h-[calc(100dvh-3rem)] sm:rounded-[28px] sm:shadow-2xl sm:shadow-slate-900/10 sm:ring-1 sm:ring-slate-900/5">
      <main className="flex-1">{children}</main>

      {!hideNav && (
        <nav className="sticky bottom-0 z-40 border-t border-slate-200/80 bg-white/90 px-6 pb-[calc(env(safe-area-inset-bottom)+0.4rem)] pt-2 backdrop-blur">
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/"
              className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                bookingActive ? "text-emerald-600" : "text-slate-400"
              }`}
            >
              <CalendarDays size={22} strokeWidth={2.2} />
              Запись
            </Link>
            <Link
              href="/me"
              className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                bookingActive ? "text-slate-400" : "text-emerald-600"
              }`}
            >
              <UserRound size={22} strokeWidth={2.2} />
              Мои записи
            </Link>
          </div>
        </nav>
      )}
    </div>
  );
}
