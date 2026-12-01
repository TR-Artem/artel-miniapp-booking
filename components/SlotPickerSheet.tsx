"use client";

import { Loader2 } from "lucide-react";
import type { AvailabilityResponse } from "@/lib/types";
import { Sheet } from "@/components/ui/Sheet";

export function SlotPickerSheet({
  open,
  onClose,
  title,
  description,
  data,
  date,
  slot,
  onDate,
  onSlot,
  onConfirm,
  loading = false,
  confirmLabel = "Перенести запись",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  data: AvailabilityResponse | null;
  date: string;
  slot: string;
  onDate: (date: string) => void;
  onSlot: (slot: string) => void;
  onConfirm: () => void;
  loading?: boolean;
  confirmLabel?: string;
}) {
  const activeDay = data?.days.find((day) => day.date === date);

  return (
    <Sheet open={open} onClose={onClose} title={title} description={description} closable={!loading}>
      {!data ? (
        <div className="space-y-3">
          <div className="skeleton h-16 w-full" />
          <div className="skeleton h-32 w-full" />
        </div>
      ) : (
        <>
          <p className="label mb-2">Дата</p>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {data.days.map((day) => {
              const [weekday, datePart] = day.label.split(", ");
              const selected = day.date === date;
              const empty = day.slots.length === 0;
              return (
                <button
                  key={day.date}
                  type="button"
                  disabled={empty}
                  onClick={() => {
                    onDate(day.date);
                    onSlot("");
                  }}
                  className={`press flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl transition ${
                    selected
                      ? "bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_10px_20px_-8px_rgba(184,69,110,0.6)]"
                      : empty
                        ? "bg-stone-100/70 text-stone-400"
                        : "bg-white text-stone-600 ring-1 ring-rose-950/5 hover:ring-rose-300"
                  }`}
                >
                  <span className="text-[10px] font-semibold uppercase opacity-80">{weekday}</span>
                  <span className="mt-0.5 font-serif text-[13px] font-semibold">{datePart}</span>
                </button>
              );
            })}
          </div>

          <p className="label mb-2 mt-5">Время</p>
          <div key={date} className="grid grid-cols-4 gap-2">
            {activeDay?.slots.map((item, index) => (
              <button
                key={item.startAt}
                type="button"
                onClick={() => onSlot(item.startAt)}
                style={{ animationDelay: `${Math.min(index, 12) * 0.02}s` }}
                className={`press animate-scale-in h-11 rounded-xl text-sm font-semibold transition ${
                  slot === item.startAt
                    ? "animate-pop bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_8px_16px_-6px_rgba(184,69,110,0.6)]"
                    : "bg-white text-stone-700 ring-1 ring-rose-950/5 hover:ring-rose-300"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {activeDay && activeDay.slots.length === 0 && (
            <div className="mt-4 rounded-2xl bg-stone-50 p-4 text-center text-sm text-stone-500">
              На этот день свободного времени нет
            </div>
          )}

          <button
            type="button"
            onClick={onConfirm}
            disabled={!slot || loading}
            className="btn-primary mt-6"
          >
            {loading ? <Loader2 size={17} className="animate-spin" /> : null}
            {loading ? "Сохраняем…" : confirmLabel}
          </button>
        </>
      )}
    </Sheet>
  );
}
