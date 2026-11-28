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
    let cancelled = false;
    let attempts = 0;
    let timer: number | undefined;

    function applyTheme() {
      const webApp = window.Telegram?.WebApp;
      const inTelegram = Boolean(webApp?.initData);
      const scheme =
        (inTelegram ? webApp?.colorScheme : undefined) ??
        (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      document.documentElement.dataset.theme = scheme;
      return scheme;
    }

    function init() {
      if (cancelled) return;
      const scheme = applyTheme();
      const webApp = window.Telegram?.WebApp;
      if (!webApp) {
        if (attempts < 30) {
          attempts += 1;
          timer = window.setTimeout(init, 100);
        }
        return;
      }
      webApp.ready();
      webApp.expand();
      if (webApp.isVersionAtLeast?.("6.1")) {
        const color = scheme === "dark" ? "#151012" : "#fdf8f6";
        webApp.setHeaderColor?.(color);
        webApp.setBackgroundColor?.(color);
      }
    }

    init();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  const hideNav = pathname === "/confirm";

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-hidden bg-surface sm:my-6 sm:min-h-[calc(100dvh-3rem)] sm:rounded-[32px] sm:shadow-2xl sm:shadow-rose-950/15 sm:ring-1 sm:ring-rose-950/5">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
        <span className="animate-drift absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blush blur-3xl" />
        <span
          className="animate-drift absolute -left-28 top-1/3 h-64 w-64 rounded-full bg-amber-100/70 blur-3xl"
          style={{ animationDelay: "-5s" }}
        />
      </div>

      <main className="relative flex-1">{children}</main>

      {!hideNav && (
        <nav className="sticky bottom-0 z-40 border-t border-rose-950/5 bg-white/80 px-4 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2 backdrop-blur-xl">
          <ul className="grid grid-cols-2 gap-1">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold transition-all duration-300 ${
                      active
                        ? "bg-blush text-brand-dark"
                        : "text-stone-400 hover:text-stone-600"
                    }`}
                  >
                    <Icon
                      size={20}
                      strokeWidth={active ? 2.4 : 2}
                      className={`transition-transform duration-300 ${active ? "scale-110" : ""}`}
                    />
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
