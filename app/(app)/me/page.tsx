"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, Gift, History, LogIn, Minus, Plus, Sparkles } from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import type { AvailabilityResponse, Booking, MeResponse } from "@/lib/types";
import { formatDateShort, formatTime } from "@/lib/format";
import { BONUS_LABELS } from "@/lib/labels";
import { track } from "@/lib/analytics";
import { PageHeader } from "@/components/PageHeader";
import { BookingCard, NextVisitCard } from "@/components/BookingCard";
import { DemoBadge } from "@/components/DemoBadge";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { StateCard } from "@/components/ui/StateCard";
import { useToast } from "@/components/ui/Toaster";
import { SlotPickerSheet } from "@/components/SlotPickerSheet";

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
const HISTORY_PAGE = 5;

type Tab = "upcoming" | "history";

export default function MePage() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [needAuth, setNeedAuth] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("upcoming");
  const [historyLimit, setHistoryLimit] = useState(HISTORY_PAGE);
  const [cancellingId, setCancellingId] = useState("");
  const [pendingCancel, setPendingCancel] = useState<Booking | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [rescheduleData, setRescheduleData] = useState<AvailabilityResponse | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlot, setRescheduleSlot] = useState("");
  const [rescheduling, setRescheduling] = useState(false);
  const notify = useToast();

  const load = useCallback(async () => {
    try {
      const [profile, list] = await Promise.all([
        apiFetch<MeResponse>("/api/me"),
        apiFetch<{ bookings: Booking[] }>("/api/me/bookings"),
      ]);
      setMe(profile);
      setBookings(list.bookings);
      setError("");
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 401) {
        setNeedAuth(true);
      } else {
        setError(
          error instanceof Error ? error.message : "Не удалось загрузить записи",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function confirmCancel() {
    const booking = pendingCancel;
    if (!booking) return;

    setCancellingId(booking.id);

    try {
      await apiFetch(`/api/bookings/${booking.id}/cancel`, { method: "POST" });
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("success");
      track("booking_cancelled", { bookingId: booking.id, bonusUsed: booking.bonusUsed });
      notify(
        `Запись отменена${booking.bonusUsed > 0 ? `, ${booking.bonusUsed} бонусов вернулись на счёт` : ""}`,
        "success",
      );
      setPendingCancel(null);
      await load();
    } catch (error) {
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("error");
      notify(error instanceof Error ? error.message : "Не удалось отменить запись", "error");
      setPendingCancel(null);
    } finally {
      setCancellingId("");
    }
  }

  async function openReschedule(booking: Booking) {
    setRescheduleTarget(booking);
    setRescheduleData(null);
    setRescheduleDate("");
    setRescheduleSlot("");
    track("reschedule_open", { bookingId: booking.id });

    try {
      const response = await apiFetch<AvailabilityResponse>(
        `/api/slots?masterId=${booking.master.id}&serviceId=${booking.service.id}`,
      );
      setRescheduleData(response);
      setRescheduleDate(response.days.find((day) => day.slots.length > 0)?.date ?? "");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Не удалось загрузить время", "error");
      setRescheduleTarget(null);
    }
  }

  async function submitReschedule() {
    if (!rescheduleTarget || !rescheduleSlot) return;
    setRescheduling(true);

    try {
      await apiFetch(`/api/bookings/${rescheduleTarget.id}/reschedule`, {
        method: "POST",
        body: JSON.stringify({ startAt: rescheduleSlot }),
      });
      track("booking_rescheduled", { bookingId: rescheduleTarget.id });
      notify("Запись перенесена", "success");
      setRescheduleTarget(null);
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Не удалось перенести запись", "error");
    } finally {
      setRescheduling(false);
    }
  }

  async function addToCalendar(booking: Booking) {
    try {
      const initData = window.Telegram?.WebApp?.initData;
      const response = await fetch(`/api/bookings/${booking.id}/ics`, {
        credentials: "same-origin",
        headers: initData ? { "x-telegram-init-data": initData } : {},
      });

      if (!response.ok) {
        throw new Error("Не удалось скачать файл календаря");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "astra-booking.ics";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      track("calendar_download", { bookingId: booking.id });
      notify("Файл календаря скачан", "success");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Не удалось скачать календарь", "error");
    }
  }

  const now = Date.now();
  const upcoming = bookings
    .filter(
      (booking) =>
        booking.status === "CONFIRMED" &&
        new Date(booking.startAt).getTime() > now,
    )
    .sort(
      (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime(),
    );

  const past = bookings
    .filter(
      (booking) =>
        booking.status !== "CONFIRMED" ||
        new Date(booking.startAt).getTime() <= now,
    )
    .sort(
      (a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime(),
    );

  const [nextVisit, ...laterVisits] = upcoming;

  if (loading) {
    return (
      <div className="px-5 pt-5">
        <div className="skeleton h-5 w-36" />
        <div className="mt-4 skeleton h-24 w-full" />
        <div className="mt-4 skeleton h-32 w-full" />
      </div>
    );
  }

  if (needAuth) {
    return (
      <div className="pb-6">
        <PageHeader title="Мои записи" backHref="/" />
        <div className="mt-4 px-5">
          <div className="card">
            <StateCard
              kind="offline"
              title="Нужен вход"
              text="Откройте приложение через Telegram-бота или войдите в демо-режим, чтобы увидеть записи."
              action={
                demoMode ? (
                  <a href="/api/demo/login?next=/me" className="btn-primary">
                    <LogIn size={18} />
                    Войти как демо-клиент
                  </a>
                ) : undefined
              }
            />
          </div>
        </div>
      </div>
    );
  }

  const TABS: { id: Tab; label: string; count: number; icon: typeof CalendarCheck }[] = [
    { id: "upcoming", label: "Предстоящие", count: upcoming.length, icon: CalendarCheck },
    { id: "history", label: "История", count: past.length, icon: History },
  ];

  return (
    <div className="pb-6">
      <PageHeader
        title="Мои записи"
        subtitle={me ? me.client.firstName : undefined}
        backHref="/"
      />

      <ConfirmSheet
        open={pendingCancel !== null}
        title="Отменить запись?"
        description={
          pendingCancel
            ? `${pendingCancel.service.name} · ${pendingCancel.master.name}, ${formatDateShort(pendingCancel.startAt)} в ${formatTime(pendingCancel.startAt)}`
            : ""
        }
        footnote={
          pendingCancel && pendingCancel.bonusUsed > 0
            ? `Списанные ${pendingCancel.bonusUsed} бонусов вернутся на счёт.`
            : "Отменить можно не позднее чем за 3 часа до визита."
        }
        destructive
        confirmLabel="Да, отменить"
        cancelLabel="Оставить"
        loading={cancellingId !== ""}
        onConfirm={confirmCancel}
        onClose={() => setPendingCancel(null)}
      />

      <SlotPickerSheet
        open={rescheduleTarget !== null}
        onClose={() => setRescheduleTarget(null)}
        title="Перенести запись"
        description={
          rescheduleTarget
            ? `${rescheduleTarget.service.name} · ${rescheduleTarget.master.name}. Сейчас: ${formatDateShort(rescheduleTarget.startAt)} в ${formatTime(rescheduleTarget.startAt)}`
            : ""
        }
        data={rescheduleData}
        date={rescheduleDate}
        slot={rescheduleSlot}
        onDate={setRescheduleDate}
        onSlot={setRescheduleSlot}
        onConfirm={submitReschedule}
        loading={rescheduling}
      />

      <div className="mt-2 px-5">
        <section className="animate-fade-up relative flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-br from-[#3a2340] to-[#1f1422] p-4 text-white shadow-[0_16px_32px_-16px_rgba(43,27,46,0.6)]">
          <div className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-rose-400/20 blur-2xl" />
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10">
            <Gift size={20} className="text-rose-300" />
          </span>
          <div className="relative min-w-0 flex-1">
            <p className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wide text-rose-100/80">
              Бонусный счёт
            </p>
            <p className="text-xl font-bold leading-tight">
              {me?.client.bonusBalance ?? 0}{" "}
              <span className="text-sm font-medium text-rose-100/85">бонусов</span>
            </p>
            <p className="mt-0.5 text-[11px] leading-4 text-rose-100/75">
              5% после визита · списать до 30% стоимости
            </p>
          </div>
        </section>
      </div>

      {error && (
        <div className="mt-4 px-5">
          <div className="card">
            <StateCard
              kind="error"
              compact
              title="Не удалось загрузить записи"
              text={error}
              action={
                <button type="button" className="btn-secondary w-full" onClick={() => load()}>
                  Повторить
                </button>
              }
            />
          </div>
        </div>
      )}

      <div className="mt-5 px-5">
        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-stone-100/70 p-1 ring-1 ring-rose-950/5">
          {TABS.map((item) => {
            const active = tab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`press flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
                  active ? "bg-white text-ink shadow-[0_6px_16px_-10px_rgba(43,27,46,0.35)]" : "text-stone-500"
                }`}
              >
                <Icon size={16} />
                {item.label}
                <span
                  className={`rounded-full px-1.5 text-[11px] font-bold ${
                    active ? "bg-blush text-brand-dark" : "bg-stone-200/70 text-stone-500"
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === "upcoming" && (
        <section className="mt-4 space-y-3 px-5" aria-label="Предстоящие записи">
          {nextVisit ? (
            <NextVisitCard
              booking={nextVisit}
              onCancel={setPendingCancel}
              onReschedule={openReschedule}
              onCalendar={addToCalendar}
              cancelling={cancellingId === nextVisit.id}
            />
          ) : (
            <div className="card flex flex-col items-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blush text-brand-dark">
                <Sparkles size={22} />
              </span>
              <p className="mt-3 font-serif text-lg text-ink">Активных записей нет</p>
              <p className="mt-1 text-sm text-stone-500">Выберите услугу и удобное время за пару минут</p>
              <Link href="/services" className="btn-primary mt-4">
                Записаться
              </Link>
            </div>
          )}

          {laterVisits.length > 0 && (
            <>
              <h2 className="label pt-3">Позже</h2>
              {laterVisits.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  onCancel={setPendingCancel}
                  onReschedule={openReschedule}
                  onCalendar={addToCalendar}
                  cancelling={cancellingId === booking.id}
                />
              ))}
            </>
          )}
        </section>
      )}

      {tab === "history" && (
        <div className="mt-4 space-y-6 px-5">
          <section aria-label="История записей">
            {past.length === 0 ? (
              <div className="card text-center text-sm text-stone-500">
                Здесь появятся ваши прошедшие и отменённые записи
              </div>
            ) : (
              <div className="space-y-3">
                {past.slice(0, historyLimit).map((booking) => (
                  <BookingCard key={booking.id} booking={booking} repeatable />
                ))}
                {past.length > historyLimit && (
                  <button
                    type="button"
                    onClick={() => setHistoryLimit((limit) => limit + HISTORY_PAGE)}
                    className="press h-11 w-full rounded-2xl bg-stone-100 text-sm font-semibold text-ink transition"
                  >
                    Показать ещё ({past.length - historyLimit})
                  </button>
                )}
              </div>
            )}
          </section>

          {me && me.bonusHistory.length > 0 && (
            <section>
              <h2 className="label mb-2 px-1">Бонусы</h2>
              <div className="card divide-y divide-stone-100 p-0 px-4">
                {me.bonusHistory.slice(0, 6).map((item) => {
                  const positive = item.amount > 0;
                  return (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                            positive ? "bg-rose-50 text-rose-600" : "bg-stone-100 text-stone-500"
                          }`}
                        >
                          {positive ? <Plus size={15} /> : <Minus size={15} />}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink">{BONUS_LABELS[item.type]}</p>
                          <p className="text-[11px] text-stone-500">
                            {formatDateShort(item.createdAt)}, {formatTime(item.createdAt)}
                          </p>
                        </div>
                      </div>
                      <span className={`shrink-0 text-sm font-bold ${positive ? "text-rose-600" : "text-stone-500"}`}>
                        {positive ? "+" : ""}
                        {item.amount}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      <div className="px-5">
        <p className="mt-6 text-center text-[11px] text-stone-500">
          Изменить запись можно не позже чем за 3 часа до визита
        </p>
        <DemoBadge />
      </div>
    </div>
  );
}
