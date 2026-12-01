"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarClock, CalendarPlus, MapPin, RefreshCw, Sparkles } from "lucide-react";
import { formatDateShort, formatDuration, formatPrice, formatTime, formatUntil } from "@/lib/format";
import { mapUrl } from "@/lib/contacts";
import type { Booking } from "@/lib/types";
import { STATUS_LABELS, STATUS_STYLES } from "@/lib/labels";
import { servicePhotoUrl } from "@/lib/service-photos";

const CHANGE_LIMIT_MS = 3 * 60 * 60 * 1000;

export function canChangeBooking(booking: Booking): boolean {
  return booking.status === "CONFIRMED" && new Date(booking.startAt).getTime() - Date.now() > CHANGE_LIMIT_MS;
}

type ActionHandlers = {
  onCancel?: (booking: Booking) => void;
  onReschedule?: (booking: Booking) => void;
  onCalendar?: (booking: Booking) => void;
  cancelling?: boolean;
};

const ACTION =
  "press inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-stone-100 px-2 text-xs font-semibold text-ink transition disabled:opacity-50";

function ServiceThumb({ name, size }: { name: string; size: number }) {
  const src = servicePhotoUrl(name);
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={size}
        height={size}
        unoptimized
        className="shrink-0 rounded-2xl object-cover ring-1 ring-rose-950/5"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blush to-white text-brand-dark"
      style={{ width: size, height: size }}
    >
      <Sparkles size={20} />
    </span>
  );
}

function MasterAvatar({ name, photoUrl }: { name: string; photoUrl: string | null }) {
  if (!photoUrl) {
    return (
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blush text-[10px] font-semibold text-brand-dark">
        {name.slice(0, 1)}
      </span>
    );
  }
  return (
    <Image src={photoUrl} alt="" width={20} height={20} unoptimized className="h-5 w-5 rounded-full object-cover" />
  );
}

export function BookingCard({
  booking,
  onCancel,
  onReschedule,
  onCalendar,
  cancelling = false,
  repeatable = false,
}: ActionHandlers & { booking: Booking; repeatable?: boolean }) {
  const canChange = canChangeBooking(booking);
  const showCalendar = Boolean(onCalendar) && booking.status === "CONFIRMED";
  const showRepeat = repeatable && booking.status !== "CONFIRMED";

  return (
    <article className="card p-4">
      <div className="flex items-start gap-3">
        <ServiceThumb name={booking.service.name} size={56} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-serif text-[17px] font-semibold leading-tight text-ink">{booking.service.name}</p>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1 ring-inset ${STATUS_STYLES[booking.status]}`}
            >
              {STATUS_LABELS[booking.status]}
            </span>
          </div>
          <p className="mt-1 text-[13px] font-medium text-ink">
            {formatDateShort(booking.startAt)} · {formatTime(booking.startAt)}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
            <MasterAvatar name={booking.master.name} photoUrl={booking.master.photoUrl} />
            <span className="truncate">
              {booking.master.name} · {formatDuration(booking.service.durationMin)}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-rose-950/5 pt-3">
        <span className="text-sm font-semibold text-ink">
          {formatPrice(booking.priceKopecks)}
          {booking.bonusUsed > 0 && (
            <span className="ml-2 text-[11px] font-medium text-brand-dark">−{booking.bonusUsed} ₽ бонусами</span>
          )}
        </span>
        {onCancel && canChange && (
          <button
            type="button"
            onClick={() => onCancel(booking)}
            disabled={cancelling}
            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 underline underline-offset-4 disabled:opacity-50"
          >
            {cancelling ? "Отменяем…" : "Отменить"}
          </button>
        )}
      </div>

      {(showCalendar || (onReschedule && canChange) || showRepeat) && (
        <div className="mt-3 flex gap-2">
          {showCalendar && (
            <button type="button" onClick={() => onCalendar?.(booking)} className={ACTION}>
              <CalendarPlus size={15} /> В календарь
            </button>
          )}
          {onReschedule && canChange && (
            <button type="button" onClick={() => onReschedule(booking)} className={ACTION}>
              <CalendarClock size={15} /> Перенести
            </button>
          )}
          {showRepeat && (
            <Link
              href={`/booking?serviceId=${booking.service.id}&masterId=${booking.master.id}`}
              className="press inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-blush text-xs font-semibold text-brand-dark transition"
            >
              <RefreshCw size={15} /> Повторить
            </Link>
          )}
        </div>
      )}
    </article>
  );
}

export function NextVisitCard({
  booking,
  onCancel,
  onReschedule,
  onCalendar,
  cancelling = false,
}: ActionHandlers & { booking: Booking }) {
  const [weekday, dayMonth] = formatDateShort(booking.startAt).split(", ");
  const [day, month] = (dayMonth ?? "").split(" ");
  const canChange = canChangeBooking(booking);

  return (
    <section className="animate-fade-up relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#3a2340] via-[#2b1b2e] to-[#1f1422] p-5 text-white shadow-[0_20px_40px_-16px_rgba(43,27,46,0.6)]">
      <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-rose-400/15 blur-3xl" />

      <p className="relative text-[11px] font-semibold uppercase tracking-[0.14em] text-gold">Ближайший визит</p>
      <p className="relative mt-1 font-serif text-2xl leading-tight">{formatUntil(booking.startAt)}</p>

      <div className="relative mt-4 flex items-center gap-4">
        <div className="flex h-[72px] w-[72px] shrink-0 flex-col items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/10">
          <span className="font-serif text-[28px] leading-none">{day}</span>
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-rose-100/85">{month}</span>
        </div>
        <div className="min-w-0">
          <p className="font-serif text-xl leading-tight">{booking.service.name}</p>
          <p className="mt-1 text-sm text-rose-100/90">
            {weekday}, {formatTime(booking.startAt)} · {formatDuration(booking.service.durationMin)}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-rose-100/90">
            <MasterAvatar name={booking.master.name} photoUrl={booking.master.photoUrl} />
            {booking.master.name}
          </p>
        </div>
      </div>

      <a
        href={mapUrl(booking.salon.address)}
        target="_blank"
        rel="noreferrer"
        className="relative mt-4 flex items-center gap-2 rounded-2xl bg-white/5 px-3.5 py-2.5 text-sm text-rose-50 ring-1 ring-white/10"
      >
        <MapPin size={15} className="shrink-0 text-gold" />
        <span className="truncate">{booking.salon.address}</span>
      </a>

      <div className="relative mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onCalendar?.(booking)}
          className="press inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-white/10 text-sm font-semibold text-white ring-1 ring-white/10 transition"
        >
          <CalendarPlus size={16} /> В календарь
        </button>
        <button
          type="button"
          onClick={() => onReschedule?.(booking)}
          disabled={!canChange}
          className="press inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-white/10 text-sm font-semibold text-white ring-1 ring-white/10 transition disabled:opacity-40"
        >
          <CalendarClock size={16} /> Перенести
        </button>
      </div>

      <div className="relative mt-3 flex items-center justify-between gap-3 text-[11px] text-rose-100/80">
        <span>{canChange ? "Перенос и отмена — до визита за 3 часа" : "Меньше 3 часов до визита — изменить нельзя"}</span>
        <button
          type="button"
          onClick={() => onCancel?.(booking)}
          disabled={!canChange || cancelling}
          className="shrink-0 font-semibold text-rose-200 underline underline-offset-4 disabled:opacity-40"
        >
          {cancelling ? "Отменяем…" : "Отменить"}
        </button>
      </div>
    </section>
  );
}
