"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Gift,
  LogIn,
  Sparkles,
  Zap,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import type { Booking, MeResponse } from "@/lib/types";
import { formatDateShort, formatTime } from "@/lib/format";
import { DemoBadge } from "@/components/DemoBadge";

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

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

  return (
    <div className="px-5 pb-6 pt-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-sm font-bold text-white">
            А
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-ink">Артель</p>
            <p className="text-[11px] leading-tight text-slate-400">
              демо-салон «Астра»
            </p>
          </div>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-600/10">
          Демо
        </span>
      </div>

      <section className="relative overflow-hidden rounded-3xl bg-ink p-6 text-white">
        <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-emerald-400/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-sky-400/10 blur-2xl" />

        <p className="relative text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
          Telegram Mini App
        </p>
        <h1 className="relative mt-2 text-[28px] font-bold leading-[1.15] tracking-tight">
          Запись за 30 секунд
        </h1>
        <p className="relative mt-2 max-w-[16rem] text-sm leading-5 text-slate-300">
          Без звонков и приложений. Выберите услугу, мастера и время прямо в
          Telegram.
        </p>

        {loading ? (
          <div className="relative mt-5 h-12 w-full animate-pulse rounded-xl bg-white/10" />
        ) : needAuth ? (
          demoMode ? (
            <a href="/api/demo/login" className="btn-primary relative mt-5">
              <LogIn size={18} />
              Войти как демо-клиент
            </a>
          ) : (
            <p className="relative mt-5 rounded-xl bg-white/10 p-3 text-xs leading-5 text-slate-200">
              Откройте приложение через Telegram-бота, чтобы записаться.
            </p>
          )
        ) : (
          <Link href="/services" className="btn-primary relative mt-5">
            Записаться
            <ArrowRight size={18} />
          </Link>
        )}

        <div className="relative mt-4 flex flex-wrap gap-2 text-[11px] text-slate-300">
          <span className="rounded-full bg-white/10 px-2.5 py-1">3 экрана</span>
          <span className="rounded-full bg-white/10 px-2.5 py-1">
            Бонусы 5%
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-1">
            Напоминание
          </span>
        </div>
      </section>

      {me && !needAuth && (
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-white p-4 ring-1 ring-slate-900/5">
          <div>
            <p className="text-xs text-slate-400">Здравствуйте</p>
            <p className="text-sm font-bold text-ink">{me.client.firstName}</p>
          </div>
          <Link
            href="/me"
            className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700"
          >
            <Gift size={16} />
            {me.client.bonusBalance} бонусов
          </Link>
        </div>
      )}

      {nextBooking && !needAuth && (
        <section className="mt-4">
          <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Ближайшая запись
          </p>
          <Link
            href="/me"
            className="block rounded-2xl bg-white p-4 ring-1 ring-slate-900/5 transition active:scale-[0.99]"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-ink">
                {nextBooking.service.name}
              </p>
              <span className="text-xs font-semibold text-emerald-600">
                {formatDateShort(nextBooking.startAt)},{" "}
                {formatTime(nextBooking.startAt)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {nextBooking.master.name} · {nextBooking.salon.name}
            </p>
          </Link>
        </section>
      )}

      <section className="mt-6">
        <h2 className="px-1 text-sm font-bold text-ink">Почему удобно</h2>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {[
            { icon: Zap, title: "Быстро", text: "3 экрана" },
            { icon: Gift, title: "Выгодно", text: "5% бонусами" },
            { icon: BellRing, title: "Не забудете", text: "напомним" },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl bg-white p-3 text-center ring-1 ring-slate-900/5"
            >
              <item.icon size={18} className="mx-auto text-emerald-500" />
              <p className="mt-1.5 text-xs font-bold text-ink">{item.title}</p>
              <p className="mt-0.5 text-[10px] leading-3 text-slate-400">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="px-1 text-sm font-bold text-ink">Как это работает</h2>
        <ol className="mt-2 space-y-2">
          {[
            "Выберите услугу и мастера",
            "Отметьте удобное время",
            "Подтвердите — и мы напомним",
          ].map((step, index) => (
            <li
              key={step}
              className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-slate-900/5"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-600">
                {index + 1}
              </span>
              <span className="text-sm text-slate-600">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
        <Sparkles size={12} />
        Сделано студией «Артель» как демо
      </div>

      <DemoBadge />
    </div>
  );
}
