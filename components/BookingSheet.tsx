"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { track } from "@/lib/analytics";
import type { AvailabilityResponse, MastersResponse } from "@/lib/types";
import { formatDuration, formatPrice } from "@/lib/format";
import { masterMeta } from "@/lib/master-meta";
import { haptic } from "@/lib/use-telegram";
import { Sheet } from "@/components/ui/Sheet";
import { StateCard } from "@/components/ui/StateCard";

type Master = MastersResponse["masters"][number];
type Slot = { startAt: string; label: string };

function SheetSkeleton() {
  return (
    <div className="space-y-7">
      <div className="flex gap-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="skeleton h-40 w-[108px] shrink-0" />
        ))}
      </div>
      <div className="flex gap-3">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="skeleton h-16 w-14 shrink-0" />
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
          <div key={item} className="skeleton h-11 w-full" />
        ))}
      </div>
    </div>
  );
}

function MasterOption({
  master,
  active,
  onSelect,
}: {
  master: Master;
  active: boolean;
  onSelect: () => void;
}) {
  const meta = masterMeta(master.name);

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={`press flex w-[108px] shrink-0 flex-col items-center rounded-lg border px-3 pb-3.5 pt-4 text-center transition-colors duration-300 ease-soft ${
        active ? "border-ink bg-white" : "border-ink/10 bg-white/60"
      }`}
    >
      <span className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-blush font-serif text-xl text-ink">
        {master.photoUrl ? (
          <Image src={master.photoUrl} alt="" width={64} height={64} unoptimized className="h-full w-full object-cover" />
        ) : (
          master.name.slice(0, 1)
        )}
      </span>
      <span className="mt-3 text-[14px] font-semibold text-ink">{master.name}</span>
      <span className="mt-0.5 text-[11px] leading-tight text-stone-500">{meta.grade}</span>
      {meta.rating !== null && (
        <span className="mt-1.5 flex items-center gap-1 text-[11px] font-medium tabular-nums text-ink">
          <Star size={11} fill="currentColor" strokeWidth={0} />
          {meta.rating.toFixed(1).replace(".", ",")}
        </span>
      )}
    </button>
  );
}

export function BookingSheet({
  open,
  onClose,
  service,
  initialMasterId = "",
}: {
  open: boolean;
  onClose: () => void;
  service: { id: string; name: string; durationMin: number; priceKopecks: number };
  initialMasterId?: string;
}) {
  const router = useRouter();
  const [masters, setMasters] = useState<Master[]>([]);
  const [masterId, setMasterId] = useState("");
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [loading, setLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setLoading(true);
    setError("");
    setMasters([]);
    setMasterId("");
    setAvailability(null);
    setSelectedSlot(null);
    setSlotsLoading(true);

    apiFetch<MastersResponse>(`/api/masters?serviceId=${service.id}`)
      .then((response) => {
        if (cancelled) return;
        setMasters(response.masters);
        const preferred = response.masters.find((master) => master.id === initialMasterId);
        setMasterId(preferred?.id ?? response.masters[0]?.id ?? "");
      })
      .catch(() => {
        if (!cancelled) setError("Не удалось загрузить мастеров");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, service.id, initialMasterId]);

  useEffect(() => {
    if (!open || !masterId) return;

    let cancelled = false;
    setSlotsLoading(true);
    setSelectedSlot(null);

    apiFetch<AvailabilityResponse>(`/api/slots?masterId=${masterId}&serviceId=${service.id}`)
      .then((response) => {
        if (cancelled) return;
        setAvailability(response);
        const firstAvailable = response.days.find((day) => day.slots.length > 0) ?? response.days[0];
        setSelectedDate(firstAvailable?.date ?? "");
      })
      .catch(() => {
        if (!cancelled) setError("Не удалось загрузить расписание");
      })
      .finally(() => {
        if (!cancelled) setSlotsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, masterId, service.id]);

  const activeDay = availability?.days.find((day) => day.date === selectedDate);
  const hasAnySlots = availability?.days.some((day) => day.slots.length > 0);
  const description = `${formatDuration(service.durationMin)} · ${formatPrice(service.priceKopecks)}`;

  function confirm() {
    if (!selectedSlot || !masterId) return;
    haptic("medium");
    track("booking_details", { serviceId: service.id, masterId, startAt: selectedSlot.startAt });
    router.push(
      `/confirm?serviceId=${service.id}&masterId=${masterId}&startAt=${encodeURIComponent(selectedSlot.startAt)}`,
    );
  }

  return (
    <Sheet open={open} onClose={onClose} title={service.name} description={description}>
      {error ? (
        <div className="card">
          <StateCard
            kind="error"
            compact
            title="Запись временно недоступна"
            text={error}
            action={
              <button type="button" className="btn-secondary w-full" onClick={() => window.location.reload()}>
                Обновить
              </button>
            }
          />
        </div>
      ) : loading ? (
        <SheetSkeleton />
      ) : (
        <div className="space-y-8">
          <section>
            <p className="label">Мастер</p>
            <div className="no-scrollbar -mx-6 mt-3 flex gap-3 overflow-x-auto px-6 pb-1">
              {masters.map((master) => (
                <MasterOption
                  key={master.id}
                  master={master}
                  active={master.id === masterId}
                  onSelect={() => {
                    haptic();
                    setMasterId(master.id);
                    track("master_selected", { masterId: master.id });
                  }}
                />
              ))}
            </div>
          </section>

          {slotsLoading ? (
            <div className="space-y-4">
              <div className="skeleton h-4 w-24" />
              <div className="flex gap-3">
                {[0, 1, 2, 3].map((item) => (
                  <div key={item} className="skeleton h-16 w-14 shrink-0" />
                ))}
              </div>
            </div>
          ) : !hasAnySlots ? (
            <div className="card">
              <StateCard
                kind="calendar"
                compact
                title="Свободного времени нет"
                text="Попробуйте выбрать другого мастера."
              />
            </div>
          ) : (
            <>
              <section>
                <p className="label">Дата</p>
                <div className="no-scrollbar -mx-6 mt-3 flex gap-2.5 overflow-x-auto px-6 pb-1">
                  {availability?.days.map((day) => {
                    const [weekday] = day.label.split(", ");
                    const empty = day.slots.length === 0;
                    const active = day.date === selectedDate;
                    return (
                      <button
                        key={day.date}
                        type="button"
                        disabled={empty}
                        aria-pressed={active}
                        onClick={() => {
                          haptic();
                          setSelectedDate(day.date);
                          setSelectedSlot(null);
                        }}
                        className={`press flex w-14 shrink-0 flex-col items-center rounded-lg border py-2.5 transition-colors duration-300 ease-soft disabled:opacity-40 ${
                          active
                            ? "border-ink bg-ink text-surface"
                            : "border-ink/10 bg-white text-ink"
                        }`}
                      >
                        <span className="text-[11px] font-medium uppercase tracking-wide">{weekday}</span>
                        <span className="mt-1.5 text-[19px] font-semibold leading-none tabular-nums">
                          {Number(day.date.slice(8))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <p className="label">Время</p>
                <div key={selectedDate} className="mt-3 grid grid-cols-4 gap-2">
                  {activeDay?.slots.map((slot, index) => {
                    const active = selectedSlot?.startAt === slot.startAt;
                    return (
                      <button
                        key={slot.startAt}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          haptic();
                          setSelectedSlot(slot);
                          track("slot_selected", { masterId, startAt: slot.startAt });
                        }}
                        style={{ animationDelay: `${Math.min(index, 12) * 0.02}s` }}
                        className={`press animate-scale-in h-11 rounded-lg border text-sm font-semibold tabular-nums transition-colors duration-300 ease-soft ${
                          active ? "border-ink bg-ink text-surface" : "border-ink/10 bg-white text-ink"
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
                {activeDay && activeDay.slots.length === 0 && (
                  <p className="mt-3 text-center text-sm text-stone-500">На этот день свободного времени нет</p>
                )}
              </section>
            </>
          )}

          <div className="space-y-3">
            <button type="button" onClick={confirm} disabled={!selectedSlot || !masterId} className="btn-primary">
              {selectedSlot ? `Продолжить · ${selectedSlot.label}` : "Выберите время"}
            </button>
            <p className="text-center text-[11px] leading-snug text-stone-500">
              Рейтинг и грейды мастеров — демо-значения
            </p>
          </div>
        </div>
      )}
    </Sheet>
  );
}
