"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  LogOut,
  Phone,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import type { AdminBookingsResponse, AvailabilityResponse, Booking } from "@/lib/types";
import { formatDateInput, formatDateLong, formatPrice, formatTime } from "@/lib/format";
import { addDaysToDateString } from "@/lib/time";
import { formatPhone } from "@/lib/phone";
import { STATUS_LABELS, STATUS_STYLES } from "@/lib/labels";
import { Sheet } from "@/components/ui/Sheet";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { StateCard } from "@/components/ui/StateCard";
import { useToast } from "@/components/ui/Toaster";

const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

type Action = "complete" | "cancel" | "remind";

function StatTile({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value: number;
  tone: string;
  icon: typeof CalendarDays;
}) {
  return (
    <div className="card flex flex-col items-start gap-1.5 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 sm:rounded-2xl ${tone}`}>
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <p className="text-[9.5px] font-semibold uppercase tracking-wide text-stone-400 sm:text-[11px]">{label}</p>
        <p className="font-serif text-xl font-semibold leading-none text-ink sm:text-2xl">{value}</p>
      </div>
    </div>
  );
}

function ActionButton({
  children,
  icon: Icon,
  tone,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  icon: typeof Check;
  tone: "primary" | "neutral" | "soft" | "danger";
  onClick: () => void;
  disabled?: boolean;
}) {
  const tones = {
    primary: "bg-brand text-white hover:bg-brand-dark",
    neutral: "bg-stone-100 text-stone-700 hover:bg-stone-200",
    soft: "bg-blush text-brand-dark hover:bg-rose-100",
    danger: "bg-white text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50",
  } as const;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`press inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-[12px] font-semibold transition disabled:opacity-40 ${tones[tone]}`}
    >
      <Icon size={13} />
      {children}
    </button>
  );
}

export function AdminDashboard() {
  const router = useRouter();
  const notify = useToast();

  const [date, setDate] = useState(() => formatDateInput(new Date()));
  const [data, setData] = useState<AdminBookingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState("");
  const [masterFilter, setMasterFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [rescheduleData, setRescheduleData] = useState<AvailabilityResponse | null>(null);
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
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setError(err instanceof Error ? err.message : "Не удалось загрузить записи");
      } finally {
        setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    load(date);
  }, [date, load]);

  async function runAction(booking: Booking, action: Action) {
    setActionId(booking.id);
    try {
      const response = await apiFetch<{ bonusEarned?: number; message?: string }>(
        `/api/admin/bookings/${booking.id}/${action}`,
        { method: "POST" },
      );

      if (action === "complete") {
        notify(`Визит завершён · начислено ${response.bonusEarned ?? 0} бонусов`, "success");
      } else if (action === "remind") {
        notify(response.message || "Напоминание отправлено", "info");
      } else {
        notify("Запись отменена, клиент получит уведомление", "success");
      }
      await load(date);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Не удалось выполнить действие", "error");
    } finally {
      setActionId("");
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    const target = cancelTarget;
    setCancelTarget(null);
    await runAction(target, "cancel");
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
      setRescheduleDate(response.days.find((day) => day.slots.length > 0)?.date ?? "");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Не удалось загрузить слоты", "error");
      setRescheduleTarget(null);
    } finally {
      setRescheduleLoading(false);
    }
  }

  async function submitReschedule() {
    if (!rescheduleTarget || !rescheduleSlot) return;
    setActionId(rescheduleTarget.id);

    try {
      await apiFetch(`/api/admin/bookings/${rescheduleTarget.id}/reschedule`, {
        method: "POST",
        body: JSON.stringify({ startAt: rescheduleSlot }),
      });
      notify("Запись перенесена, клиент получит уведомление", "success");
      setRescheduleTarget(null);
      await load(date);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Не удалось перенести запись", "error");
    } finally {
      setActionId("");
    }
  }

  async function logout() {
    await apiFetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    router.replace("/admin/login");
    router.refresh();
  }

  async function confirmReset() {
    setResetting(true);
    try {
      await apiFetch("/api/admin/demo/reset", { method: "POST" });
      notify("Демо-данные пересозданы", "success");
      setResetOpen(false);
      await load(date);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Не удалось сбросить данные", "error");
    } finally {
      setResetting(false);
    }
  }

  const activeDay = rescheduleData?.days.find((day) => day.date === rescheduleDate);
  const formattedDate = formatDateLong(`${date}T12:00:00+03:00`);

  const masterOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const booking of data?.bookings ?? []) {
      map.set(booking.master.id, booking.master.name);
    }
    return [...map.entries()];
  }, [data]);

  const filteredBookings = useMemo(
    () =>
      (data?.bookings ?? []).filter(
        (booking) =>
          (!masterFilter || booking.master.id === masterFilter) &&
          (!statusFilter || booking.status === statusFilter),
      ),
    [data, masterFilter, statusFilter],
  );

  function exportCsv() {
    const rows = [
      ["Дата", "Время", "Клиент", "Телефон", "Услуга", "Мастер", "Статус", "Сумма, ₽"],
      ...filteredBookings.map((booking) => [
        formatDateLong(booking.startAt),
        formatTime(booking.startAt),
        booking.clientName,
        booking.clientPhone,
        booking.service.name,
        booking.master.name,
        STATUS_LABELS[booking.status],
        String(Math.round(booking.priceKopecks / 100)),
      ]),
    ];
    const csv =
      "\ufeff" +
      rows
        .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(";"))
        .join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `astra-bookings-${date}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-surface pb-16">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-blush to-transparent" />

      <header className="sticky top-0 z-30 border-b border-rose-950/5 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3">
          <div className="flex shrink-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3a2340] to-[#1f1422] text-gold shadow-[0_8px_18px_-8px_rgba(43,27,46,0.6)]">
              <Sparkles size={17} />
            </div>
            <div>
              <p className="whitespace-nowrap font-serif text-[15px] font-semibold leading-tight text-ink">Астра · админ</p>
              <p className="whitespace-nowrap text-[11px] leading-tight text-stone-400">панель записей</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Link href="/" className="btn-ghost hidden sm:inline-flex">
              Приложение
            </Link>
            <button type="button" onClick={logout} className="btn-ghost">
              <LogOut size={15} />
              Выйти
            </button>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-5xl px-5 py-6">
        <div className="animate-fade-up flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Расписание</p>
            <h1 className="mt-1 font-serif text-[28px] font-semibold leading-tight tracking-tight text-ink">
              {formattedDate}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex h-11 items-center rounded-2xl bg-white p-1 ring-1 ring-rose-950/5">
              <button
                type="button"
                onClick={() => setDate(addDaysToDateString(date, -1))}
                aria-label="Предыдущий день"
                className="press flex h-9 w-9 items-center justify-center rounded-xl text-stone-500 hover:bg-blush hover:text-brand-dark"
              >
                <ChevronLeft size={17} />
              </button>
              <input
                type="date"
                value={date}
                onChange={(event) => event.target.value && setDate(event.target.value)}
                className="w-36 bg-transparent px-1 text-center text-sm font-medium text-stone-700 outline-none"
              />
              <button
                type="button"
                onClick={() => setDate(addDaysToDateString(date, 1))}
                aria-label="Следующий день"
                className="press flex h-9 w-9 items-center justify-center rounded-xl text-stone-500 hover:bg-blush hover:text-brand-dark"
              >
                <ChevronRight size={17} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => load(date)}
              aria-label="Обновить"
              className="press flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-stone-500 ring-1 ring-rose-950/5 hover:text-brand-dark"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        <section className="animate-fade-up mt-6 grid grid-cols-3 gap-3" style={{ animationDelay: "0.08s" }}>
          <StatTile label="Всего" value={data?.summary.total ?? 0} tone="bg-blush text-brand-dark" icon={CalendarDays} />
          <StatTile label="Завершено" value={data?.summary.completed ?? 0} tone="bg-violet-50 text-violet-700" icon={Check} />
          <StatTile label="Отменено" value={data?.summary.cancelled ?? 0} tone="bg-rose-50 text-rose-600" icon={X} />
        </section>

        {data && data.summary.byMaster.length > 0 && (
          <section className="animate-fade-up mt-4 flex flex-wrap items-center gap-2" style={{ animationDelay: "0.12s" }}>
            <span className="label mr-1">Загрузка</span>
            {data.summary.byMaster.map((row) => (
              <span
                key={row.name}
                className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-stone-600 ring-1 ring-rose-950/5"
              >
                {row.name}
                <span className="rounded-full bg-blush px-1.5 text-[11px] font-semibold text-brand-dark">
                  {row.count}
                </span>
              </span>
            ))}
          </section>
        )}

        <section className="animate-fade-up mt-4 flex flex-wrap items-center gap-2" style={{ animationDelay: "0.14s" }}>
          <select
            value={masterFilter}
            onChange={(event) => setMasterFilter(event.target.value)}
            className="h-10 rounded-xl border border-stone-200 bg-white px-3 text-xs font-medium text-stone-700 outline-none focus:border-brand"
            aria-label="Фильтр по мастеру"
          >
            <option value="">Все мастера</option>
            {masterOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="h-10 rounded-xl border border-stone-200 bg-white px-3 text-xs font-medium text-stone-700 outline-none focus:border-brand"
            aria-label="Фильтр по статусу"
          >
            <option value="">Все статусы</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          {(masterFilter || statusFilter) && (
            <button
              type="button"
              onClick={() => {
                setMasterFilter("");
                setStatusFilter("");
              }}
              className="text-xs font-medium text-stone-500 underline underline-offset-4"
            >
              Сбросить
            </button>
          )}

          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredBookings.length === 0}
            className="press ml-auto inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-3 text-xs font-semibold text-white disabled:opacity-40"
          >
            <Download size={14} />
            CSV
          </button>
        </section>

        <section className="mt-6 space-y-3">
          {loading && !data &&
            [0, 1, 2].map((item) => <div key={item} className="skeleton h-28 w-full" />)}

          {error && (
            <div className="card">
              <StateCard
                kind="error"
                title="Не удалось загрузить записи"
                text={error}
                action={
                  <button type="button" className="btn-secondary w-full" onClick={() => load(date)}>
                    Повторить
                  </button>
                }
              />
            </div>
          )}

          {filteredBookings.map((booking, index) => {
            const busy = actionId === booking.id;
            return (
              <article
                key={booking.id}
                className="card animate-fade-up group flex gap-4 overflow-hidden !p-0"
                style={{ animationDelay: `${Math.min(index, 8) * 0.05}s` }}
              >
                <div className="flex w-24 shrink-0 flex-col items-center justify-center bg-gradient-to-b from-blush to-white px-3 py-5 text-center">
                  <span className="font-serif text-2xl font-semibold leading-none text-ink">
                    {formatTime(booking.startAt)}
                  </span>
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-stone-500">
                    <Clock size={10} />
                    {booking.service.durationMin} мин
                  </span>
                </div>

                <div className="min-w-0 flex-1 py-4 pr-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-serif text-[17px] font-semibold text-ink">
                        {booking.service.name}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-500">Мастер · {booking.master.name}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${STATUS_STYLES[booking.status]}`}>
                      {STATUS_LABELS[booking.status]}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600">
                    <span className="font-semibold text-stone-700">{booking.clientName}</span>
                    <a
                      href={`tel:${booking.clientPhone}`}
                      className="inline-flex items-center gap-1 font-medium text-brand-dark hover:underline"
                    >
                      <Phone size={11} />
                      {formatPhone(booking.clientPhone)}
                    </a>
                    <span className="text-stone-400">·</span>
                    <span className="text-stone-500">{formatPrice(booking.priceKopecks)}</span>
                    {booking.bonusUsed > 0 && (
                      <span className="text-stone-400">бонусы −{booking.bonusUsed} ₽</span>
                    )}
                  </div>

                  {booking.status === "CONFIRMED" && (
                    <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-stone-100 pt-3">
                      <ActionButton icon={Check} tone="primary" disabled={busy} onClick={() => runAction(booking, "complete")}>
                        Завершить
                      </ActionButton>
                      <ActionButton icon={Send} tone="soft" disabled={busy} onClick={() => runAction(booking, "remind")}>
                        Напомнить
                      </ActionButton>
                      <ActionButton icon={CalendarDays} tone="neutral" disabled={busy} onClick={() => openReschedule(booking)}>
                        Перенести
                      </ActionButton>
                      <ActionButton icon={X} tone="danger" disabled={busy} onClick={() => setCancelTarget(booking)}>
                        Отменить
                      </ActionButton>
                    </div>
                  )}
                </div>
              </article>
            );
          })}

          {!loading && !error && filteredBookings.length === 0 && (
            <div className="card">
              <StateCard
                kind="calendar"
                title={data?.bookings.length ? "По фильтру ничего нет" : "На этот день записей нет"}
                text={data?.bookings.length ? "Измените мастера или статус." : "Свободный день — хороший повод напомнить клиентам о себе."}
              />
            </div>
          )}
        </section>

        {demoMode && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="press inline-flex items-center gap-1.5 rounded-full border border-dashed border-stone-300 px-4 py-2 text-xs font-medium text-stone-500 transition hover:border-brand hover:text-brand-dark"
            >
              <RotateCcw size={12} />
              Сбросить демо-данные
            </button>
          </div>
        )}
      </main>

      <ConfirmSheet
        open={cancelTarget !== null}
        title="Отменить запись?"
        description={
          cancelTarget
            ? `${cancelTarget.clientName} · ${cancelTarget.service.name}, ${formatTime(cancelTarget.startAt)}. Клиент получит сообщение в Telegram.`
            : ""
        }
        footnote="Бонусы, списанные при записи, вернутся клиенту."
        destructive
        confirmLabel="Отменить запись"
        cancelLabel="Не отменять"
        onConfirm={confirmCancel}
        onClose={() => setCancelTarget(null)}
      />

      <ConfirmSheet
        open={resetOpen}
        title="Сбросить демо-данные?"
        description="Все записи, мастера и бонусы вернутся к стартовому набору демо-салона."
        footnote="Текущие записи и история бонусов будут удалены без возможности восстановления."
        destructive
        confirmLabel="Сбросить"
        cancelLabel="Отмена"
        loading={resetting}
        onConfirm={confirmReset}
        onClose={() => setResetOpen(false)}
      />

      <Sheet
        open={rescheduleTarget !== null}
        onClose={() => setRescheduleTarget(null)}
        title="Перенести запись"
        description={
          rescheduleTarget
            ? `${rescheduleTarget.clientName} · ${rescheduleTarget.service.name}, мастер ${rescheduleTarget.master.name}`
            : ""
        }
      >
        {rescheduleLoading ? (
          <div className="space-y-3">
            <div className="skeleton h-16 w-full" />
            <div className="skeleton h-32 w-full" />
          </div>
        ) : (
          <>
            <p className="label mb-2">Дата</p>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {rescheduleData?.days.map((day) => {
                const [weekday, datePart] = day.label.split(", ");
                const selected = day.date === rescheduleDate;
                const empty = day.slots.length === 0;
                return (
                  <button
                    key={day.date}
                    type="button"
                    disabled={empty}
                    onClick={() => {
                      setRescheduleDate(day.date);
                      setRescheduleSlot("");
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
            <div key={rescheduleDate} className="grid grid-cols-4 gap-2">
              {activeDay?.slots.map((slot, index) => {
                const selected = rescheduleSlot === slot.startAt;
                return (
                  <button
                    key={slot.startAt}
                    type="button"
                    onClick={() => setRescheduleSlot(slot.startAt)}
                    style={{ animationDelay: `${Math.min(index, 12) * 0.02}s` }}
                    className={`press animate-scale-in h-11 rounded-xl text-sm font-semibold transition ${
                      selected
                        ? "animate-pop bg-gradient-to-br from-brand to-brand-dark text-white shadow-[0_8px_16px_-6px_rgba(184,69,110,0.6)]"
                        : "bg-white text-stone-700 ring-1 ring-rose-950/5 hover:ring-rose-300"
                    }`}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>

            {activeDay && activeDay.slots.length === 0 && (
              <div className="mt-4 rounded-2xl bg-stone-50 p-4 text-center text-sm text-stone-500">
                На этот день свободного времени нет
              </div>
            )}

            <button
              type="button"
              onClick={submitReschedule}
              disabled={!rescheduleSlot || actionId === rescheduleTarget?.id}
              className="btn-primary mt-6"
            >
              {actionId === rescheduleTarget?.id ? "Переносим…" : "Перенести запись"}
            </button>
          </>
        )}
      </Sheet>
    </div>
  );
}
