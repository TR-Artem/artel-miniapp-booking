"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Clock, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { track } from "@/lib/analytics";
import type { AvailabilityResponse, MastersResponse } from "@/lib/types";
import { formatDuration, formatPrice } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { StepProgress } from "@/components/StepProgress";
import { StateCard } from "@/components/ui/StateCard";

const AVATAR_TONES = [
  "from-rose-300 to-brand",
  "from-amber-200 to-gold",
  "from-violet-300 to-fuchsia-500",
  "from-sky-200 to-indigo-400",
];

function Skeleton() {
  return (
    <div className="space-y-5 px-5 pt-5">
      <div className="skeleton h-20 w-full" />
      <div className="flex gap-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="skeleton h-32 w-28 shrink-0" />
        ))}
      </div>
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="skeleton h-16 w-16 shrink-0" />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="skeleton h-12 w-full" />
        ))}
      </div>
    </div>
  );
}

function BookingFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const serviceId = searchParams.get("serviceId") ?? "";
  const preselectedMasterId = searchParams.get("masterId") ?? "";

  const [data, setData] = useState<MastersResponse | null>(null);
  const [masterId, setMasterId] = useState("");
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<{ startAt: string; label: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!serviceId) {
      setError("Услуга не выбрана");
      setLoading(false);
      return;
    }

    let cancelled = false;
    apiFetch<MastersResponse>(`/api/masters?serviceId=${serviceId}`)
      .then((response) => {
        if (cancelled) return;
        setData(response);
        const preferred = response.masters.find(
          (master) => master.id === preselectedMasterId,
        );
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
  }, [serviceId, preselectedMasterId]);

  useEffect(() => {
    if (!masterId || !serviceId) return;

    let cancelled = false;
    setSlotsLoading(true);
    setSelectedSlot(null);

    apiFetch<AvailabilityResponse>(`/api/slots?masterId=${masterId}&serviceId=${serviceId}`)
      .then((response) => {
        if (cancelled) return;
        setAvailability(response);
        const firstAvailable =
          response.days.find((day) => day.slots.length > 0) ?? response.days[0];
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
  }, [masterId, serviceId]);

  const activeDay =
    availability?.days.find((day) => day.date === selectedDate) ??
    availability?.days.find((day) => day.slots.length > 0);

  const hasAnySlots = availability?.days.some((day) => day.slots.length > 0);

  if (loading) return <Skeleton />;

  if (error || !data) {
    return (
      <div className="px-5 pt-5">
        <PageHeader title="Запись" backHref="/services" />
        <div className="card mt-4">
          <StateCard kind="error" compact title="Запись временно недоступна" text={error || "Попробуйте ещё раз чуть позже."} action={
            <button type="button" className="btn-secondary w-full" onClick={() => window.location.reload()}>
              Обновить
            </button>
          } />
        </div>
      </div>
    );
  }

  return (
    <div className="pb-8">
      <div className="animate-fade-up pt-2">
        <PageHeader title="К кому и когда?" subtitle={data.service.name} backHref="/services" />
      </div>

      <div className="mt-4">
        <StepProgress current={2} />
      </div>

      <div className="animate-fade-up mt-5 px-5" style={{ animationDelay: "0.05s" }}>
        <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-blush to-white p-4 ring-1 ring-rose-950/5">
          <div>
            <p className="font-serif text-[16px] font-semibold text-ink">{data.service.name}</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-500">
              <Clock size={12} />
              {formatDuration(data.service.durationMin)}
            </p>
          </div>
          <p className="font-serif text-lg font-semibold text-brand-dark">
            {formatPrice(data.service.priceKopecks)}
          </p>
        </div>
      </div>

      <section className="animate-fade-up mt-6" style={{ animationDelay: "0.1s" }}>
        <h2 className="label px-5">Мастер</h2>
        <div className="mt-2.5 flex gap-3 overflow-x-auto px-5 pb-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {data.masters.map((master, index) => {
            const active = master.id === masterId;
            return (
              <button
                key={master.id}
                type="button"
                onClick={() => {
                  setMasterId(master.id);
                  track("master_selected", { masterId: master.id });
                }}
                className={`press flex w-[7.75rem] shrink-0 flex-col items-center rounded-3xl border p-3.5 text-center transition-all duration-300 ${
                  active
                    ? "border-brand bg-white shadow-[0_12px_24px_-12px_rgba(184,69,110,0.45)]"
                    : "border-transparent bg-white/70 ring-1 ring-rose-950/5"
                }`}
              >
                <span
                  className={`relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br text-lg font-semibold text-white transition-transform duration-500 ${
                    AVATAR_TONES[index % AVATAR_TONES.length]
                  } ${active ? "scale-105" : ""}`}
                >
                  {master.photoUrl ? (
                    <Image
                      src={master.photoUrl}
                      alt={master.name}
                      width={56}
                      height={56}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    master.name.slice(0, 1)
                  )}
                  {active && (
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 animate-scale-in items-center justify-center rounded-full bg-white text-[10px] text-brand">
                      ✓
                    </span>
                  )}
                </span>
                <span className="mt-2.5 text-sm font-semibold text-ink">{master.name}</span>
                <span className="mt-0.5 line-clamp-2 text-[10px] leading-3 text-stone-500">
                  {master.specialization}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {slotsLoading ? (
        <div className="mt-6 space-y-3 px-5">
          <div className="skeleton h-3 w-24" />
          <div className="flex gap-2">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="skeleton h-16 w-16 shrink-0" />
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="skeleton h-12 w-full" />
            ))}
          </div>
        </div>
      ) : !hasAnySlots ? (
        <div className="mt-6 px-5">
          <div className="card">
            <StateCard
              kind="calendar"
              compact
              title="Свободного времени нет"
              text="Попробуйте выбрать другого мастера или дату позже."
            />
          </div>
        </div>
      ) : (
        <>
          <section className="animate-fade-up mt-6" style={{ animationDelay: "0.15s" }}>
            <h2 className="label px-5">Дата</h2>
            <div className="mt-2.5 flex gap-2 overflow-x-auto px-5 pb-1 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {availability?.days.map((day) => {
                const active = day.date === selectedDate;
                const empty = day.slots.length === 0;
                const [weekday, datePart] = day.label.split(", ");
                return (
                  <button
                    key={day.date}
                    type="button"
                    disabled={empty}
                    onClick={() => {
                      setSelectedDate(day.date);
                      setSelectedSlot(null);
                    }}
                    className={`press flex h-[4.25rem] w-16 shrink-0 flex-col items-center justify-center rounded-2xl transition-all duration-300 ${
                      active
                        ? "animate-pop bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_10px_20px_-8px_rgba(184,69,110,0.6)]"
                        : empty
                          ? "bg-stone-100/60 text-stone-300"
                          : "bg-white text-stone-600 ring-1 ring-rose-950/5"
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
                      {weekday}
                    </span>
                    <span className="mt-1 font-serif text-[13px] font-semibold">{datePart}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="mt-6 px-5">
            <h2 className="label">Время</h2>
            <div key={selectedDate} className="mt-2.5 grid grid-cols-3 gap-2">
              {activeDay?.slots.map((slot, index) => {
                const active = selectedSlot?.startAt === slot.startAt;
                return (
                  <button
                    key={slot.startAt}
                    type="button"
                    onClick={() => {
                      setSelectedSlot(slot);
                      track("slot_selected", { masterId, startAt: slot.startAt });
                    }}
                    className={`press h-12 animate-scale-in rounded-2xl text-sm font-semibold transition-all duration-300 ${
                      active
                        ? "animate-pop bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_10px_20px_-8px_rgba(184,69,110,0.6)]"
                        : "bg-white text-stone-700 ring-1 ring-rose-950/5 hover:ring-rose-300"
                    }`}
                    style={{ animationDelay: `${Math.min(index, 12) * 0.025}s` }}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>
            {activeDay && activeDay.slots.length === 0 && (
              <p className="mt-3 rounded-2xl bg-stone-100/70 p-3 text-center text-xs text-stone-500">
                На этот день свободного времени нет
              </p>
            )}
          </section>
        </>
      )}

      <div className="mt-7 px-5">
        <button
          type="button"
          disabled={!selectedSlot || !masterId}
          onClick={() => {
            if (!selectedSlot) return;
            track("booking_details", { serviceId, masterId, startAt: selectedSlot.startAt });
            router.push(
              `/confirm?serviceId=${serviceId}&masterId=${masterId}&startAt=${encodeURIComponent(selectedSlot.startAt)}`,
            );
          }}
          className="btn-primary"
        >
          <Sparkles size={18} />
          {selectedSlot ? `Продолжить · ${selectedSlot.label}` : "Выберите время"}
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <BookingFlow />
    </Suspense>
  );
}
