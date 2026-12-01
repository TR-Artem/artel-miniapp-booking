"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CalendarCheck,
  Droplets,
  Flower2,
  Gift,
  LogIn,
  MapPin,
  Sparkles,
  Star,
  Zap,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { track } from "@/lib/analytics";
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
    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_10px_20px_-8px_rgba(184,69,110,0.6)]">
      <span className="text-xl font-bold leading-none">{day}</span>
      <span className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-rose-100">
        {month.replace(".", "")}
      </span>
    </div>
  );
}

function Sparkle({ className, delay = "0s" }: { className: string; delay?: string }) {
  return (
    <Star
      aria-hidden
      size={12}
      fill="currentColor"
      className={`absolute animate-twinkle text-gold ${className}`}
      style={{ animationDelay: delay }}
    />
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
      <header className="animate-fade-up">
        <p className="text-sm font-medium text-stone-500">
          {firstName ? `Рады видеть, ${firstName}` : "Добро пожаловать"}
        </p>
        <h1 className="mt-1 font-serif text-[30px] font-semibold leading-tight tracking-tight text-ink">
          Салон «Астра»
        </h1>
      </header>

      <section
        className="animate-fade-up relative mt-5 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#3a2340] via-[#2b1b2e] to-[#1f1422] p-6 text-white shadow-[0_24px_48px_-16px_rgba(43,27,46,0.55)]"
        style={{ animationDelay: "0.08s" }}
      >
        <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 animate-drift rounded-full bg-brand/40 blur-3xl" />
        <div
          className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 animate-drift rounded-full bg-gold/25 blur-3xl"
          style={{ animationDelay: "-6s" }}
        />

        <Flower2
          aria-hidden
          size={120}
          strokeWidth={1}
          className="pointer-events-none absolute -bottom-8 -right-6 animate-float text-rose-200/20"
        />
        <Sparkle className="right-10 top-10" />
        <Sparkle className="right-24 top-20" delay="1.2s" />
        <Sparkle className="left-8 top-28" delay="2.1s" />

        <div className="relative flex items-center gap-2">
          <Sparkles size={14} className="text-gold" />
          <p className="eyebrow !text-gold">Онлайн-запись</p>
        </div>
        <h2 className="relative mt-3 font-serif text-[26px] font-semibold leading-[1.15] tracking-tight">
          Ваш следующий визит — за 30&nbsp;секунд
        </h2>
        <p className="relative mt-2 text-sm leading-relaxed text-rose-100/80">
          Выберите услугу и мастера, а мы напомним за сутки. Бонусы — за каждый визит.
        </p>

        <div className="relative mt-6">
          {loading ? (
            <div className="skeleton h-13 w-full !bg-white/10" />
          ) : needAuth ? (
            demoMode ? (
              <a href="/api/demo/login" className="btn-primary">
                <LogIn size={18} />
                Войти как демо-клиент
              </a>
            ) : (
              <p className="rounded-2xl bg-white/10 p-3 text-center text-xs leading-5 text-rose-50">
                Откройте приложение через Telegram-бота, чтобы записаться.
              </p>
            )
          ) : (
            <Link
              href="/services"
              className="btn-primary"
              onClick={() => track("booking_started", { source: "home" })}
            >
              Записаться
              <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          )}
        </div>
      </section>

      {!loading && !needAuth && me && (
        <Link
          href="/me"
          className="animate-fade-up press mt-3 flex items-center justify-between rounded-2xl bg-white p-4 ring-1 ring-rose-950/5 shadow-[0_8px_24px_-12px_rgba(43,27,46,0.12)]"
          style={{ animationDelay: "0.16s" }}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 animate-float items-center justify-center rounded-2xl bg-gradient-to-br from-gold/30 to-blush text-brand-dark">
              <Gift size={20} />
            </span>
            <div>
              <p className="text-xs text-stone-500">Бонусный счёт</p>
              <p className="font-serif text-lg font-semibold text-ink">
                {me.client.bonusBalance}{" "}
                <span className="font-sans text-sm font-medium text-stone-500">бонусов</span>
              </p>
            </div>
          </div>
          <ArrowRight size={18} className="text-stone-400" />
        </Link>
      )}

      {nextBooking && !needAuth && (
        <section className="animate-fade-up mt-7" style={{ animationDelay: "0.24s" }}>
          <h2 className="label mb-2.5 px-1">Ближайший визит</h2>
          <Link
            href="/me"
            className="card press flex items-center gap-4"
          >
            <DateChip iso={nextBooking.startAt} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-serif text-[17px] font-semibold text-ink">
                {nextBooking.service.name}
              </p>
              <p className="mt-0.5 truncate text-xs text-stone-500">
                {nextBooking.master.name} · {formatTime(nextBooking.startAt)}
              </p>
              <p className="mt-1.5 flex items-center gap-1 truncate text-[11px] text-stone-400">
                <MapPin size={11} />
                {nextBooking.salon.address}
              </p>
            </div>
            <CalendarCheck size={18} className="shrink-0 text-brand" />
          </Link>
        </section>
      )}

      <section className="animate-fade-up mt-7 px-5" style={{ animationDelay: "0.28s" }}>
        <div className="relative overflow-hidden rounded-[24px]">
          <Image
            src="/salon.jpg"
            alt="Интерьер салона «Астра»"
            width={1200}
            height={800}
            className="h-44 w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1f1422] via-[#1f1422]/60 to-[#1f1422]/5" />
          <div className="absolute bottom-4 left-4 right-4 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-gold">Атмосфера</p>
            <p className="mt-1 font-serif text-[20px] leading-tight text-white">
              Свет, зеркала и немного магии
            </p>
          </div>
        </div>
      </section>

      <section className="animate-fade-up mt-7" style={{ animationDelay: "0.32s" }}>
        <h2 className="label mb-2.5 px-1">Почему нам доверяют</h2>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { icon: Zap, title: "Быстро", text: "3 экрана" },
            { icon: Gift, title: "Выгодно", text: "5% бонусами" },
            { icon: BellRing, title: "Без забот", text: "напомним" },
          ].map((item, index) => (
            <div
              key={item.title}
              className="animate-scale-in flex flex-col items-start rounded-2xl bg-white p-3.5 ring-1 ring-rose-950/5"
              style={{ animationDelay: `${0.4 + index * 0.08}s` }}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blush text-brand-dark">
                <item.icon size={17} />
              </span>
              <p className="mt-3 text-[13px] font-semibold text-ink">{item.title}</p>
              <p className="mt-0.5 text-[11px] leading-4 text-stone-500">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="animate-fade-up mt-7" style={{ animationDelay: "0.48s" }}>
        <h2 className="label mb-2.5 px-1">Как это работает</h2>
        <ol className="relative space-y-3 rounded-2xl bg-white p-4 ring-1 ring-rose-950/5">
          {[
            { text: "Выберите услугу и мастера", icon: Droplets },
            { text: "Отметьте удобное время", icon: CalendarCheck },
            { text: "Подтвердите — и мы напомним", icon: BellRing },
          ].map((step, index, all) => (
            <li key={step.text} className="relative flex items-center gap-3">
              {index < all.length - 1 && (
                <span className="absolute left-[15px] top-9 h-[calc(100%-6px)] w-px bg-gradient-to-b from-rose-200 to-transparent" />
              )}
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-dark text-xs font-bold text-white shadow-[0_6px_12px_-6px_rgba(184,69,110,0.7)]">
                {index + 1}
              </span>
              <span className="flex-1 text-sm text-stone-600">{step.text}</span>
              <step.icon size={16} className="text-rose-300" />
            </li>
          ))}
        </ol>
      </section>

      <DemoBadge />
    </div>
  );
}
