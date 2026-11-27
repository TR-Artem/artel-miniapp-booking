"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  Clock,
  LogOut,
  Phone,
  RefreshCw,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import type {
  AdminBookingsResponse,
  AvailabilityResponse,
  Booking,
} from "@/lib/types";
import {
  formatDateInput,
  formatDateLong,
  formatPrice,
  formatTime,
} from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { STATUS_LABELS, STATUS_STYLES } from "@/lib/labels";

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export function AdminDashboard() {
  const router = useRouter();

  const [date, setDate] = useState(() => formatDateInput(new Date()));
  const [data, setData] = useState<AdminBookingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [actionId, setActionId] = useState("");

  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [rescheduleData, setRescheduleData] =
    useState<AvailabilityResponse | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlot, setRescheduleSlot] = useState("");
  const [rescheduleLoading, setRescheduleLoading] = useState(false);

  const load = useCallback(
    async (targetDate: string) => {
      setLoading(true);
      try {
        const response = await apiFetch<AdminBookingsResponse>(
          `/api/admin/bookings?date=${targetDate}`,
        );
        setData(response);
        setError("");
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setError(
          error instanceof Error ? error.message : "Не удалось загрузить записи",
        );
      } finally {
        setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    load(date);
  }, [date, load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  async function act(
    booking: Booking,
    action: "complete" | "cancel" | "remind",
  ) {
    if (
      action === "cancel" &&
      !window.confirm("Отменить запись? Клиент получит уведомление.")
    ) {
      return;
    }

    setActionId(booking.id);
    try {
      const response = await apiFetch<{
        bonusEarned?: number;
        message?: string;
      }>(`/api/admin/bookings/${booking.id}/${action}`, { method: "POST" });

      setToast(
        action === "complete"
          ? `Визит завершён. Начислено ${response.bonusEarned ?? 0} бонусов`
          : action === "remind"
            ? response.message || "Готово"
            : "Запись отменена",
      );
      await load(date);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Не удалось выполнить");
    } finally {
      setActionId("");
    }
  }

  async function openReschedule(booking: Booking) {
    setRescheduleTarget(booking);
    setRescheduleData(null);
    setRescheduleDate("");
    setRescheduleSlot("");
    setRescheduleLoading(true);

    try {
      const response = await apiFetch<AvailabilityResponse>(
        `/api/slots?masterId=${booking.master.id}&serviceId=${booking.service.id}`,
      );
      setRescheduleData(response);
      setRescheduleDate(
        response.days.find((day) => day.slots.length > 0)?.date ?? "",
      );
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Не удалось загрузить слоты");
      setRescheduleTarget(null);
    } finally {
      setRescheduleLoading(false);
    }
  }

  async function submitReschedule() {
    if (!rescheduleTarget || !rescheduleSlot) return;
    setActionId(rescheduleTarget.id);

    try {
      await apiFetch(
        `/api/admin/bookings/${rescheduleTarget.id}/reschedule`,
        {
          method: "POST",
          body: JSON.stringify({ startAt: rescheduleSlot }),
        },
      );
      setToast("Запись перенесена");
      setRescheduleTarget(null);
      await load(date);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Не удалось перенести");
    } finally {
      setActionId("");
    }
  }

  async function logout() {
    await apiFetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    router.replace("/admin/login");
    router.refresh();
  }

  async function resetDemo() {
    if (!window.confirm("Сбросить демо-данные? Все записи будут пересозданы.")) {
      return;
    }

    try {
      await apiFetch("/api/admin/demo/reset", { method: "POST" });
      setToast("Демо-данные обновлены");
      await load(date);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Не удалось сбросить");
    }
  }

  const activeDay = rescheduleData?.days.find(
    (day) => day.date === rescheduleDate,
  );

  return (
    <div className="min-h-dvh bg-slate-100 pb-10">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-sm font-bold text-white">
              А
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-ink">
                Админка · Астра
              </p>
              <p className="text-[11px] leading-tight text-slate-400">
                демо-салон · записи
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Link href="/" className="btn-ghost">
              Приложение
            </Link>
            <button type="button" onClick={logout} className="btn-ghost">
              <LogOut size={16} />
              Выйти
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              Записи на день
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Отмена, перенос и напоминания
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-brand"
            />
            <button
              type="button"
              onClick={() => load(date)}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition active:scale-95"
              aria-label="Обновить"
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-600">
            {error}
          </div>
        )}

        <section className="mt-4 grid grid-cols-3 gap-2">
          {[
            { label: "Всего", value: data?.summary.total ?? 0, tone: "text-ink" },
            {
              label: "Завершено",
              value: data?.summary.completed ?? 0,
              tone: "text-sky-600",
            },
            {
              label: "Отменено",
              value: data?.summary.cancelled ?? 0,
              tone: "text-rose-500",
            },
          ].map((item) => (
            <div key={item.label} className="card py-3">
              <p className="text-[11px] font-medium text-slate-400">
                {item.label}
              </p>
              <p className={`mt-0.5 text-2xl font-bold ${item.tone}`}>
                {item.value}
              </p>
            </div>
          ))}
        </section>

        {data && data.summary.byMaster.length > 0 && (
          <section className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Загрузка
            </span>
            {data.summary.byMaster.map((row) => (
              <span
                key={row.name}
                className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-900/5"
              >
                {row.name}: {row.count}
              </span>
            ))}
          </section>
        )}

        <section className="mt-5 space-y-2">
          {loading &&
            [0, 1, 2].map((item) => (
              <div key={item} className="skeleton h-24 w-full" />
            ))}

          {!loading &&
            data?.bookings.map((booking) => (
              <article key={booking.id} className="card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-14 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-slate-50">
                      <span className="text-base font-bold text-ink">
                        {formatTime(booking.startAt)}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {booking.service.durationMin} мин
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink">
                        {booking.service.name} · {booking.master.name}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">
                          {booking.clientName}
                        </span>
                        <a
                          href={`tel:${booking.clientPhone}`}
                          className="inline-flex items-center gap-1 text-emerald-600"
                        >
                          <Phone size={11} />
                          {formatPhone(booking.clientPhone)}
                        </a>
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                        <Clock size={11} />
                        {formatDateLong(booking.startAt)} ·{" "}
                        {formatPrice(booking.priceKopecks)}
                        {booking.bonusUsed > 0 && ` · бонусы −${booking.bonusUsed} ₽`}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${STATUS_STYLES[booking.status]}`}
                    >
                      {STATUS_LABELS[booking.status]}
                    </span>

                    {booking.status === "CONFIRMED" && (
                      <div className="flex flex-wrap justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => act(booking, "complete")}
                          disabled={actionId === booking.id}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-sky-50 px-2 text-[11px] font-semibold text-sky-700 disabled:opacity-50"
                        >
                          <Check size={13} />
                          Завершить
                        </button>
                        <button
                          type="button"
                          onClick={() => openReschedule(booking)}
                          disabled={actionId === booking.id}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-100 px-2 text-[11px] font-semibold text-slate-600 disabled:opacity-50"
                        >
                          <CalendarDays size={13} />
                          Перенести
                        </button>
                        <button
                          type="button"
                          onClick={() => act(booking, "remind")}
                          disabled={actionId === booking.id}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-50 px-2 text-[11px] font-semibold text-emerald-700 disabled:opacity-50"
                        >
                          <Send size={13} />
                          Напомнить
                        </button>
                        <button
                          type="button"
                          onClick={() => act(booking, "cancel")}
                          disabled={actionId === booking.id}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-rose-50 px-2 text-[11px] font-semibold text-rose-600 disabled:opacity-50"
                        >
                          <X size={13} />
                          Отменить
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}

          {!loading && data?.bookings.length === 0 && (
            <div className="card py-10 text-center">
              <CalendarDays size={28} className="mx-auto text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-ink">
                На этот день записей нет
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Выберите другую дату
              </p>
            </div>
          )}
        </section>

        {demoMode && (
          <div className="mt-8 flex justify-end">
            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 underline decoration-slate-300"
            >
              <RotateCcw size={12} />
              Сбросить демо-данные
            </button>
          </div>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl bg-ink px-4 py-3 text-center text-sm font-medium text-white shadow-xl">
          {toast}
        </div>
      )}

      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-5"
          role="dialog"
          aria-modal="true"
          onClick={() => setRescheduleTarget(null)}
        >
          <div
            className="max-h-[86dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-3xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">
                  Перенести запись
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {rescheduleTarget.clientName} ·{" "}
                  {rescheduleTarget.service.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500"
                aria-label="Закрыть"
              >
                <X size={17} />
              </button>
            </div>

            {rescheduleLoading ? (
              <div className="mt-5 space-y-2">
                <div className="skeleton h-14 w-full" />
                <div className="skeleton h-28 w-full" />
              </div>
            ) : (
              <>
                <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {rescheduleData?.days.map((day) => (
                    <button
                      key={day.date}
                      type="button"
                      disabled={day.slots.length === 0}
                      onClick={() => {
                        setRescheduleDate(day.date);
                        setRescheduleSlot("");
                      }}
                      className={`flex h-14 w-16 shrink-0 flex-col items-center justify-center rounded-xl border text-[10px] font-semibold transition ${
                        day.date === rescheduleDate
                          ? "border-brand bg-brand text-white"
                          : day.slots.length === 0
                            ? "border-slate-100 bg-slate-50 text-slate-300"
                            : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      <span className="text-[9px] uppercase">
                        {day.label.split(", ")[0]}
                      </span>
                      <span className="mt-0.5 text-[10px] font-bold">
                        {day.label.split(", ")[1]}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2">
                  {activeDay?.slots.map((slot) => (
                    <button
                      key={slot.startAt}
                      type="button"
                      onClick={() => setRescheduleSlot(slot.startAt)}
                      className={`h-10 rounded-xl border text-sm font-semibold transition ${
                        rescheduleSlot === slot.startAt
                          ? "border-brand bg-brand text-white"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>

                {activeDay && activeDay.slots.length === 0 && (
                  <p className="mt-4 rounded-xl bg-slate-100 p-3 text-center text-xs text-slate-500">
                    На этот день свободного времени нет
                  </p>
                )}

                <button
                  type="button"
                  onClick={submitReschedule}
                  disabled={!rescheduleSlot || actionId === rescheduleTarget.id}
                  className="btn-primary mt-5"
                >
                  {actionId === rescheduleTarget.id
                    ? "Переносим..."
                    : "Перенести запись"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
