"use client";

import { CalendarDays, Clock, MapPin, Scissors } from "lucide-react";
import type { Booking } from "@/lib/types";
import { formatDateLong, formatDuration, formatPrice, formatTime } from "@/lib/format";
import { STATUS_LABELS, STATUS_STYLES } from "@/lib/labels";

export function BookingCard({
  booking,
  onCancel,
  cancelling = false,
}: {
  booking: Booking;
  onCancel?: (booking: Booking) => void;
  cancelling?: boolean;
}) {
  const startsInMs = new Date(booking.startAt).getTime() - Date.now();
  const canCancel =
    booking.status === "CONFIRMED" && startsInMs > 3 * 60 * 60 * 1000;

  return (
    <article className="card animate-fade-up press">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-stone-400">
            {booking.salon.name}
          </p>
          <h3 className="mt-0.5 text-base font-bold text-ink">
            {booking.service.name}
          </h3>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${STATUS_STYLES[booking.status]}`}
        >
          {STATUS_LABELS[booking.status]}
        </span>
      </div>

      <div className="mt-3 space-y-1.5 text-sm text-stone-600">
        <p className="flex items-center gap-2">
          <CalendarDays size={15} className="text-stone-400" />
          {formatDateLong(booking.startAt)}
        </p>
        <p className="flex items-center gap-2">
          <Clock size={15} className="text-stone-400" />
          {formatTime(booking.startAt)} ·{" "}
          {formatDuration(booking.service.durationMin)}
        </p>
        <p className="flex items-center gap-2">
          <Scissors size={15} className="text-stone-400" />
          {booking.master.name}
        </p>
        <p className="flex items-center gap-2">
          <MapPin size={15} className="text-stone-400" />
          {booking.salon.address}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3">
        <p className="text-sm font-semibold text-ink">
          {formatPrice(booking.priceKopecks)}
          {booking.bonusUsed > 0 && (
            <span className="ml-1 text-xs font-medium text-rose-600">
              · бонусы −{booking.bonusUsed} ₽
            </span>
          )}
        </p>

        {onCancel && booking.status === "CONFIRMED" && (
          <div className="text-right">
            <button
              type="button"
              onClick={() => onCancel(booking)}
              disabled={!canCancel || cancelling}
              className="text-xs font-semibold text-rose-500 disabled:text-stone-300"
            >
              {cancelling ? "Отменяем..." : "Отменить"}
            </button>
            {!canCancel && (
              <p className="mt-0.5 text-[10px] text-stone-400">
                Позже чем за 3 часа
              </p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
