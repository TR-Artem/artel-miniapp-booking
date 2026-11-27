"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Clock, UserRound } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import type {
  AvailabilityResponse,
  MastersResponse,
} from "@/lib/types";
import { formatDuration, formatPrice } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";

function BookingFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const serviceId = searchParams.get("serviceId") ?? "";

  const [data, setData] = useState<MastersResponse | null>(null);
  const [masterId, setMasterId] = useState("");
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(
    null,
  );
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<{
    startAt: string;
    label: string;
  } | null>(null);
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
        setMasterId(response.masters[0]?.id ?? "");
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
  }, [serviceId]);

  useEffect(() => {
    if (!masterId || !serviceId) return;

    let cancelled = false;
    setSlotsLoading(true);
    setSelectedSlot(null);

    apiFetch<AvailabilityResponse>(
      `/api/slots?masterId=${masterId}&serviceId=${serviceId}`,
    )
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

  if (loading) {
    return (
      <div className="px-5 pt-5">
        <div className="skeleton h-5 w-40" />
        <div className="mt-4 skeleton h-20 w-full" />
        <div className="mt-4 flex gap-2">
          {[0, 1, 2].map((item) => (
            <div key={item} className="skeleton h-16 w-24" />
          ))}
        </div>
        <div className="mt-6 skeleton h-40 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="px-5 pt-5">
        <PageHeader title="Запись" backHref="/services" />
        <div className="card mt-4 text-sm text-rose-600">
          {error || "Что-то пошло не так"}
        </div>
      </div>
    );
  }

  return (
    <div className="pb-6">
      <PageHeader
        title="К кому и когда?"
        subtitle={data.service.name}
        backHref="/services"
      />

      <div className="mt-2 px-5">
        <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-900/5">
          <div>
            <p className="text-sm font-bold text-ink">{data.service.name}</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
              <Clock size={12} />
              {formatDuration(data.service.durationMin)}
            </p>
          </div>
          <p className="text-sm font-bold text-ink">
            {formatPrice(data.service.priceKopecks)}
          </p>
        </div>
      </div>

      <section className="mt-5">
        <h2 className="px-5 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Мастер
        </h2>
        <div className="mt-2 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {data.masters.map((master) => {
            const active = master.id === masterId;
            return (
              <button
                key={master.id}
                type="button"
                onClick={() => setMasterId(master.id)}
                className={`flex w-[8.5rem] shrink-0 flex-col items-center rounded-2xl border p-3 text-center transition ${
                  active
                    ? "border-brand bg-emerald-50/60"
                    : "border-slate-200 bg-white"
                }`}
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold ${
                    active
                      ? "bg-brand text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {master.name.slice(0, 1)}
                </span>
                <span className="mt-2 text-sm font-semibold text-ink">
                  {master.name}
                </span>
                <span className="mt-0.5 line-clamp-2 text-[10px] leading-3 text-slate-400">
                  {master.specialization}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {slotsLoading ? (
        <div className="mt-5 px-5">
          <div className="skeleton h-3 w-24" />
          <div className="mt-2 flex gap-2">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="skeleton h-14 w-16" />
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="skeleton h-11 w-full" />
            ))}
          </div>
        </div>
      ) : !hasAnySlots ? (
        <div className="mt-6 px-5">
          <div className="card text-center">
            <UserRound size={24} className="mx-auto text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-ink">
              Свободного времени нет
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Попробуйте выбрать другого мастера
            </p>
          </div>
        </div>
      ) : (
        <>
          <section className="mt-5">
            <h2 className="px-5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Дата
            </h2>
            <div className="mt-2 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                    className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border text-center transition ${
                      active
                        ? "border-brand bg-brand text-white"
                        : empty
                          ? "border-slate-100 bg-slate-50 text-slate-300"
                          : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    <span className="text-[10px] font-medium uppercase">
                      {weekday}
                    </span>
                    <span className="mt-0.5 text-[11px] font-bold">
                      {datePart}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="mt-5 px-5">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Время
            </h2>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {activeDay?.slots.map((slot) => {
                const active = selectedSlot?.startAt === slot.startAt;
                return (
                  <button
                    key={slot.startAt}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={`h-11 rounded-xl border text-sm font-semibold transition ${
                      active
                        ? "border-brand bg-brand text-white"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>
            {activeDay && activeDay.slots.length === 0 && (
              <p className="mt-3 rounded-xl bg-slate-100 p-3 text-center text-xs text-slate-500">
                На этот день свободного времени нет
              </p>
            )}
          </section>
        </>
      )}

      <div className="mt-6 px-5">
        <button
          type="button"
          disabled={!selectedSlot || !masterId}
          onClick={() => {
            if (!selectedSlot) return;
            router.push(
              `/confirm?serviceId=${serviceId}&masterId=${masterId}&startAt=${encodeURIComponent(
                selectedSlot.startAt,
              )}`,
            );
          }}
          className="btn-primary"
        >
          Продолжить
          <ChevronRight size={18} />
        </button>
        <p className="mt-2 text-center text-[11px] text-slate-400">
          Свободные слоты на 14 дней вперёд
        </p>
      </div>
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense
      fallback={
        <div className="px-5 pt-5">
          <div className="skeleton h-5 w-40" />
          <div className="mt-4 skeleton h-20 w-full" />
        </div>
      }
    >
      <BookingFlow />
    </Suspense>
  );
}
