"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, LogIn } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { track } from "@/lib/analytics";
import type { Booking, MeResponse } from "@/lib/types";
import { DISPLAY_TIMEZONE, formatTime } from "@/lib/format";
import { DemoBadge } from "@/components/DemoBadge";

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

const STEPS = [
  { n: "01", text: "Услуга и мастер" },
  { n: "02", text: "Удобное время" },
  { n: "03", text: "Подтверждение и напоминание" },
];

function visitParts(iso: string) {
  const parts = new Intl.DateTimeFormat("ru-RU", {
    timeZone: DISPLAY_TIMEZONE,
    day: "numeric",
    month: "short",
  }).formatToParts(new Date(iso));
  return {
    day: parts.find((part) => part.type === "day")?.value ?? "",
    month: (parts.find((part) => part.type === "month")?.value ?? "").replace(".", ""),
  };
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
            (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime(),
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
  const visit = nextBooking ? visitParts(nextBooking.startAt) : null;

  return (
    <div className="px-5 pb-8 pt-8">
      <header className="animate-fade-up">
        <p className="text-[13px] text-stone-500">Салон красоты · Москва</p>
        <h1 className="mt-1 font-serif text-[56px] leading-[0.9] text-ink">Астра</h1>
        <p className="mt-4 max-w-[17rem] text-[15px] leading-relaxed text-stone-600">
          {firstName ? `Рады видеть, ${firstName}. ` : "Добро пожаловать. "}
          Запись за три шага. Напомним за сутки до визита.
        </p>
      </header>

      <figure className="animate-fade-up mt-6" style={{ animationDelay: "0.06s" }}>
        <div className="overflow-hidden rounded-lg">
          <Image
            src="/salon.jpg"
            alt="Интерьер салона «Астра»"
            width={1200}
            height={800}
            priority
            className="h-52 w-full object-cover"
          />
        </div>
        <figcaption className="mt-2 flex items-baseline justify-between text-xs text-stone-500">
          <span>Два филиала</span>
          <span>Центральный и Северный</span>
        </figcaption>
      </figure>

      <div className="animate-fade-up mt-5" style={{ animationDelay: "0.12s" }}>
        {loading ? (
          <div className="skeleton h-12 w-full" />
        ) : needAuth ? (
          demoMode ? (
            <a href="/api/demo/login" className="btn-primary">
              <LogIn size={18} />
              Войти как демо-клиент
            </a>
          ) : (
            <p className="rounded-lg border border-ink/10 p-3 text-center text-sm text-stone-600">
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
            <ArrowRight size={18} />
          </Link>
        )}
      </div>

      {!loading && !needAuth && me && (
        <Link
          href="/me"
          className="animate-fade-up mt-6 flex items-baseline justify-between border-t border-ink/10 pt-4"
          style={{ animationDelay: "0.16s" }}
        >
          <span>
            <span className="block font-serif text-lg text-ink">Бонусы</span>
            <span className="text-xs text-stone-500">5% после визита, списать до 30%</span>
          </span>
          <span className="font-serif text-[32px] leading-none text-ink">{me.client.bonusBalance}</span>
        </Link>
      )}

      {nextBooking && visit && !needAuth && (
        <Link
          href="/me"
          className="animate-fade-up mt-4 flex items-baseline justify-between border-t border-ink/10 pt-4"
          style={{ animationDelay: "0.2s" }}
        >
          <span className="min-w-0">
            <span className="block font-serif text-lg text-ink">Ближайший визит</span>
            <span className="mt-0.5 block truncate text-sm text-stone-500">
              {nextBooking.service.name} · {nextBooking.master.name}
            </span>
          </span>
          <span className="shrink-0 pl-4 text-right">
            <span className="block font-serif text-[32px] leading-none text-ink">{visit.day}</span>
            <span className="text-xs text-stone-500">
              {visit.month} · {formatTime(nextBooking.startAt)}
            </span>
          </span>
        </Link>
      )}

      <ol className="animate-fade-up mt-6 border-t border-ink/10" style={{ animationDelay: "0.24s" }}>
        {STEPS.map((step) => (
          <li key={step.n} className="flex items-baseline gap-4 border-b border-ink/10 py-3">
            <span className="font-serif text-lg text-brand">{step.n}</span>
            <span className="text-[15px] text-ink">{step.text}</span>
          </li>
        ))}
      </ol>

      <DemoBadge />
    </div>
  );
}
