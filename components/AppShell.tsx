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
      const top = webApp.contentSafeAreaInset?.top ?? 0;
      document.documentElement.style.setProperty("--tg-top", `${top}px`);
      if (webApp.isVersionAtLeast?.("6.1")) {
        const color = scheme === "dark" ? "#161514" : "#f9f8f6";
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
    <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col bg-surface sm:my-6 sm:min-h-[calc(100dvh-3rem)] sm:rounded-xl sm:border sm:border-ink/10 overflow-x-clip">
      <main className="relative flex-1">{children}</main>

      {!hideNav && (
        <nav className="sticky bottom-0 z-40 border-t border-ink/10 bg-surface px-2 pb-[calc(env(safe-area-inset-bottom)+0.4rem)]">
          <ul className="grid grid-cols-2">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                      active ? "text-brand-dark" : "text-stone-500"
                    }`}
                  >
                    {active && <span className="absolute inset-x-8 top-0 h-0.5 bg-brand" />}
                    <Icon size={20} strokeWidth={active ? 2.2 : 1.8} />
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
