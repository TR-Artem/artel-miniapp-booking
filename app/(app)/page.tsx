"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CalendarCheck,
  Gift,
  LogIn,
  MapPin,
  Sparkles,
  Zap,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import type { Booking, MeResponse } from "@/lib/types";
import { DISPLAY_TIMEZONE, formatTime } from "@/lib/format";
import { DemoBadge } from "@/components/DemoBadge";

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

function DateChip({ iso }: { iso: string }) {
  const parts = new Intl.DateTimeFormat("ru-RU", {
    timeZone: DISPLAY_TIMEZONE,
    day: "numeric",
    month: "short",
  }).formatToParts(new Date(iso));
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";

  return (
    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-ink text-white">
      <span className="text-lg font-bold leading-none">{day}</span>
      <span className="mt-1 text-[10px] font-medium uppercase tracking-wide text-slate-300">
        {month.replace(".", "")}
      </span>
    </div>
  );
}

export default function HomePage() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [nextBooking, setNextBooking] = useState<Booking | null>(null);
  const [needAuth, setNeedAuth] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [profile, bookings] = await Promise.all([
          apiFetch<MeResponse>("/api/me"),
          apiFetch<{ bookings: Booking[] }>("/api/me/bookings"),
        ]);
        if (cancelled) return;

        const upcoming = bookings.bookings
          .filter(
            (booking) =>
              booking.status === "CONFIRMED" &&
              new Date(booking.startAt).getTime() > Date.now(),
          )
          .sort(
            (a, b) =>
              new Date(a.startAt).getTime() - new Date(b.startAt).getTime(),
          );

        setMe(profile);
        setNextBooking(upcoming[0] ?? null);
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiClientError && error.status === 401) {
          setNeedAuth(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const firstName = me?.client.firstName;

  return (
    <div className="px-5 pb-6 pt-6">
      <header>
        <p className="text-sm font-medium text-slate-400">
          {firstName ? `Привет, ${firstName}` : "Добро пожаловать"}
        </p>
        <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-ink">
          Салон «Астра»
        </h1>
      </header>

      <section className="relative mt-5 overflow-hidden rounded-3xl bg-ink p-6 text-white shadow-[0_20px_40px_-12px_rgba(31,41,55,0.45)]">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-400/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-12 h-44 w-44 rounded-full bg-sky-400/15 blur-3xl" />

        <div className="relative flex items-center gap-2">
          <Sparkles size={14} className="text-emerald-300" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
            Онлайн-запись
          </p>
        </div>
        <h2 className="relative mt-3 text-2xl font-bold leading-[1.2] tracking-tight">
          Выберите услугу и время за 30&nbsp;секунд
        </h2>
        <p className="relative mt-2 text-sm leading-relaxed text-slate-300">
          Без звонков. Напомним за сутки, бонусы за каждый визит.
        </p>

        <div className="relative mt-6">
          {loading ? (
            <div className="h-12 w-full animate-pulse rounded-2xl bg-white/10" />
          ) : needAuth ? (
            demoMode ? (
              <a href="/api/demo/login" className="btn-primary">
                <LogIn size={18} />
                Войти как демо-клиент
              </a>
            ) : (
              <p className="rounded-2xl bg-white/10 p-3 text-center text-xs leading-5 text-slate-200">
                Откройте приложение через Telegram-бота, чтобы записаться.
              </p>
            )
          ) : (
            <Link href="/services" className="btn-primary">
              Записаться
              <ArrowRight size={18} />
            </Link>
          )}
        </div>
      </section>

      {!loading && !needAuth && me && (
        <Link
          href="/me"
          className="mt-3 flex items-center justify-between rounded-2xl bg-white p-4 ring-1 ring-slate-900/5 transition active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Gift size={19} />
            </span>
            <div>
              <p className="text-xs text-slate-400">Бонусный счёт</p>
              <p className="text-base font-bold text-ink">
                {me.client.bonusBalance}{" "}
                <span className="text-sm font-medium text-slate-500">бонусов</span>
              </p>
            </div>
          </div>
          <ArrowRight size={18} className="text-slate-300" />
        </Link>
      )}

      {nextBooking && !needAuth && (
        <section className="mt-6">
          <h2 className="mb-2.5 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Ближайший визит
          </h2>
          <Link
            href="/me"
            className="card flex items-center gap-4 transition active:scale-[0.99]"
          >
            <DateChip iso={nextBooking.startAt} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold text-ink">
                {nextBooking.service.name}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {nextBooking.master.name} · {formatTime(nextBooking.startAt)}
              </p>
              <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-400">
                <MapPin size={11} />
                {nextBooking.salon.address}
              </p>
            </div>
            <CalendarCheck size={18} className="shrink-0 text-emerald-500" />
          </Link>
        </section>
      )}

      <section className="mt-7">
        <h2 className="mb-2.5 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Почему удобно
        </h2>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { icon: Zap, title: "Быстро", text: "3 экрана" },
            { icon: Gift, title: "Выгодно", text: "5% бонусами" },
            { icon: BellRing, title: "Не забудете", text: "напомним" },
          ].map((item) => (
            <div
              key={item.title}
              className="flex flex-col items-start rounded-2xl bg-white p-3.5 ring-1 ring-slate-900/5"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <item.icon size={17} />
              </span>
              <p className="mt-3 text-[13px] font-bold text-ink">{item.title}</p>
              <p className="mt-0.5 text-[11px] leading-4 text-slate-400">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-7">
        <h2 className="mb-2.5 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Как это работает
        </h2>
        <ol className="relative space-y-2.5 rounded-2xl bg-white p-4 ring-1 ring-slate-900/5">
          {[
            "Выберите услугу и мастера",
            "Отметьте удобное время",
            "Подтвердите — и мы напомним",
          ].map((step, index, all) => (
            <li key={step} className="relative flex items-center gap-3">
              {index < all.length - 1 && (
                <span className="absolute left-[13px] top-8 h-[calc(100%-4px)] w-px bg-slate-200" />
              )}
              <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
                {index + 1}
              </span>
              <span className="text-sm text-slate-600">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <DemoBadge />
    </div>
  );
}
