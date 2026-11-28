"use client";

import Link from "next/link";
import { CalendarPlus, CalendarClock, MapPin, Phone, RefreshCw, X } from "lucide-react";
import { formatDateShort, formatDuration, formatPrice, formatTime } from "@/lib/format";
import { SALON_PHONE, SALON_PHONE_HREF, mapUrl } from "@/lib/contacts";
import type { Booking } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/labels";

export function BookingCard({
  booking,
  onCancel,
  onReschedule,
  onCalendar,
  repeatable = false,
  cancelling = false,
}: {
  booking: Booking;
  onCancel?: (booking: Booking) => void;
  onReschedule?: (booking: Booking) => void;
  onCalendar?: (booking: Booking) => void;
  repeatable?: boolean;
  cancelling?: boolean;
}) {
  const startsInMs = new Date(booking.startAt).getTime() - Date.now();
  const canCancel = booking.status === "CONFIRMED" && startsInMs > 3 * 60 * 60 * 1000;
  const canChange = booking.status === "CONFIRMED" && startsInMs > 3 * 60 * 60 * 1000;
  const [weekday, dayMonth] = formatDateShort(booking.startAt).split(", ");
  const [day, month] = (dayMonth ?? "").split(" ");

  return (
    <article className="ticket flex items-stretch">
      <div className="flex w-[28%] shrink-0 flex-col items-center justify-center py-5">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink/50">{weekday}</span>
        <span className="display mt-1 text-[40px] text-ink">{day}</span>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-brand">{month}</span>
      </div>

      <span className="perforation my-4" aria-hidden />

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-4 py-4">
        <div className="flex items-start justify-between gap-2">
          <p className="font-serif text-[19px] leading-tight text-ink">{booking.service.name}</p>
          <span className="shrink-0 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink/50">
            {STATUS_LABELS[booking.status]}
          </span>
        </div>
        <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink/65">
          {formatTime(booking.startAt)} · {formatDuration(booking.service.durationMin)} · {booking.master.name}
        </p>
        <p className="flex items-center gap-1 truncate text-xs text-ink/50">
          <MapPin size={11} className="shrink-0" />
          <a href={mapUrl(booking.salon.address)} target="_blank" rel="noreferrer" className="truncate underline-offset-2 hover:underline">
            {booking.salon.address}
          </a>
        </p>
        <a href={SALON_PHONE_HREF} className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-dark">
          <Phone size={11} />
          {SALON_PHONE}
        </a>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-2.5">
          <span className="font-mono text-[13px] text-ink">
            {formatPrice(booking.priceKopecks)}
            {booking.bonusUsed > 0 && (
              <span className="ml-2 text-[10px] text-brand">−{booking.bonusUsed} ₽ бонусами</span>
            )}
          </span>

          <div className="flex flex-wrap items-center gap-2.5">
            {onCalendar && booking.status !== "CANCELLED_BY_CLIENT" && booking.status !== "CANCELLED_BY_ADMIN" && (
              <button
                type="button"
                onClick={() => onCalendar(booking)}
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink/55 underline underline-offset-4 transition hover:text-brand"
              >
                <CalendarPlus size={12} /> В календарь
              </button>
            )}
            {onReschedule && canChange && (
              <button
                type="button"
                onClick={() => onReschedule(booking)}
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink/55 underline underline-offset-4 transition hover:text-brand"
              >
                <CalendarClock size={12} /> Перенести
              </button>
            )}
            {onCancel && canCancel && (
              <button
                type="button"
                onClick={() => onCancel(booking)}
                disabled={cancelling}
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink/55 underline underline-offset-4 transition hover:text-brand disabled:opacity-40"
              >
                <X size={12} /> {cancelling ? "Отменяем…" : "Отменить"}
              </button>
            )}
            {repeatable && booking.status !== "CONFIRMED" && (
              <Link
                href={`/booking?serviceId=${booking.service.id}&masterId=${booking.master.id}`}
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink/55 underline underline-offset-4 transition hover:text-brand"
              >
                <RefreshCw size={12} /> Повторить
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
