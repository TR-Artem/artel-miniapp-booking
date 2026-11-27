"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Gift,
  MapPin,
  Scissors,
  Sparkles,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import type { BookingContextResponse } from "@/lib/types";
import {
  formatDateLong,
  formatDuration,
  formatPrice,
  formatTime,
  plural,
} from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { PageHeader } from "@/components/PageHeader";

function ConfirmFlow() {
  const searchParams = useSearchParams();

  const serviceId = searchParams.get("serviceId") ?? "";
  const masterId = searchParams.get("masterId") ?? "";
  const startAt = searchParams.get("startAt") ?? "";

  const [context, setContext] = useState<BookingContextResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadErrorCode, setLoadErrorCode] = useState("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bonusOn, setBonusOn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState(false);
  const [earned, setEarned] = useState(0);

  useEffect(() => {
    if (!serviceId || !masterId || !startAt) {
      setLoadError("Не хватает данных для записи");
      setLoading(false);
      return;
    }

    let cancelled = false;
    apiFetch<BookingContextResponse>(
      `/api/booking-context?serviceId=${serviceId}&masterId=${masterId}&startAt=${encodeURIComponent(
        startAt,
      )}`,
    )
      .then((response) => {
        if (cancelled) return;
        setContext(response);
        setName(response.client.name);
        setPhone(
          response.client.phone ? formatPhone(response.client.phone) : "",
        );
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message =
          error instanceof Error ? error.message : "Не удалось проверить время";
        setLoadError(message);
        if (error instanceof ApiClientError) setLoadErrorCode(error.code);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [serviceId, masterId, startAt]);

  const bonusUsed = bonusOn && context ? context.maxBonus : 0;
  const totalKopecks = context ? context.service.priceKopecks - bonusUsed * 100 : 0;
  const canSubmit =
    Boolean(context) &&
    name.trim().length >= 2 &&
    phone.replace(/\D/g, "").length >= 10 &&
    !submitting;

  async function submit() {
    if (!context || !canSubmit) return;
    setSubmitting(true);
    setSubmitError("");

    try {
      await apiFetch<{ booking: unknown }>("/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          serviceId: context.service.id,
          masterId: context.master.id,
          startAt: context.startAt,
          clientName: name.trim(),
          clientPhone: phone,
          bonusUsed,
        }),
      });

      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("success");
      setEarned(
        Math.floor(((context.service.priceKopecks - bonusUsed * 100) / 100) * 0.05),
      );
      setSuccess(true);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Не удалось создать запись";
      setSubmitError(message);
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("error");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="px-5 pt-5">
        <div className="skeleton h-5 w-44" />
        <div className="mt-4 skeleton h-36 w-full" />
        <div className="mt-4 skeleton h-24 w-full" />
      </div>
    );
  }

  if (loadError || !context) {
    return (
      <div className="pb-6">
        <PageHeader title="Проверьте запись" backHref="/services" />
        <div className="mt-4 px-5">
          <div className="card text-center">
            <p className="text-sm font-semibold text-ink">
              Это время уже недоступно
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {loadError}
            </p>
            <Link
              href={
                serviceId
                  ? `/booking?serviceId=${serviceId}`
                  : "/services"
              }
              className="btn-primary mt-4"
            >
              Выбрать другое время
            </Link>
            {loadErrorCode === "UNAUTHORIZED" && (
              <a
                href="/api/demo/login?next=/"
                className="mt-2 block text-xs font-semibold text-emerald-600"
              >
                Войти как демо-клиент
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="px-5 pb-8 pt-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
          <CheckCircle2 size={34} className="text-emerald-500" />
        </div>
        <h1 className="mt-4 text-center text-2xl font-bold text-ink">
          Готово!
        </h1>
        <p className="mt-1 text-center text-sm text-slate-500">
          Ваша запись: {formatDateLong(context.startAt)} в{" "}
          {formatTime(context.startAt)}
        </p>

        <div className="card mt-6 space-y-2 text-sm text-slate-600">
          <p className="flex items-center gap-2">
            <Scissors size={16} className="text-slate-400" />
            {context.service.name} · {context.master.name}
          </p>
          <p className="flex items-center gap-2">
            <MapPin size={16} className="text-slate-400" />
            {context.salon.name}, {context.salon.address}
          </p>
          <p className="flex items-center gap-2">
            <Gift size={16} className="text-emerald-500" />
            После визита начислим {earned}{" "}
            {plural(earned, "бонус", "бонуса", "бонусов")}
          </p>
        </div>

        <div className="mt-6 space-y-2">
          <Link href="/me" className="btn-primary">
            Мои записи
          </Link>
          <Link href="/" className="btn-secondary w-full">
            На главную
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-6">
      <PageHeader
        title="Проверьте запись"
        subtitle={context.salon.name}
        backHref={`/booking?serviceId=${context.service.id}`}
      />

      <div className="mt-2 px-5">
        <div className="card space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-base font-bold text-ink">
              {context.service.name}
            </p>
            <p className="text-base font-bold text-ink">
              {formatPrice(context.service.priceKopecks)}
            </p>
          </div>
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <Scissors size={15} className="text-slate-400" />
            {context.master.name} · {context.master.specialization}
          </p>
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <CalendarDays size={15} className="text-slate-400" />
            {formatDateLong(context.startAt)}
          </p>
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <Clock size={15} className="text-slate-400" />
            {formatTime(context.startAt)} ·{" "}
            {formatDuration(context.service.durationMin)}
          </p>
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <MapPin size={15} className="text-slate-400" />
            {context.salon.address}
          </p>
        </div>
      </div>

      <div className="mt-4 px-5">
        <div className="card space-y-3">
          <div>
            <label className="label" htmlFor="name">
              Имя
            </label>
            <input
              id="name"
              className="input mt-1.5"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Как к вам обращаться"
              autoComplete="name"
            />
          </div>
          <div>
            <label className="label" htmlFor="phone">
              Телефон
            </label>
            <input
              id="phone"
              className="input mt-1.5"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+7 999 123-45-67"
              inputMode="tel"
              autoComplete="tel"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 px-5">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-ink">Бонусы</p>
              <p className="mt-0.5 text-xs text-slate-400">
                Доступно {context.bonusBalance} · можно списать{" "}
                {context.maxBonus} ₽
              </p>
            </div>
            <button
              type="button"
              disabled={context.maxBonus <= 0}
              onClick={() => setBonusOn((value) => !value)}
              className={`relative h-7 w-12 rounded-full transition ${
                bonusOn ? "bg-brand" : "bg-slate-200"
              } disabled:opacity-40`}
              aria-pressed={bonusOn}
              aria-label="Списать бонусы"
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${
                  bonusOn ? "left-6" : "left-1"
                }`}
              />
            </button>
          </div>

          <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Стоимость</span>
              <span>{formatPrice(context.service.priceKopecks)}</span>
            </div>
            {bonusUsed > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Бонусы</span>
                <span>−{formatPrice(bonusUsed * 100)}</span>
              </div>
            )}
            <div className="flex justify-between pt-1 text-base font-bold text-ink">
              <span>Итого</span>
              <span>{formatPrice(totalKopecks)}</span>
            </div>
          </div>
        </div>
      </div>

      {submitError && (
        <div className="mt-4 px-5">
          <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600">
            {submitError}
            {submitError.includes("заняли") && (
              <Link
                href={`/booking?serviceId=${context.service.id}`}
                className="mt-1 block font-semibold underline"
              >
                Выбрать другое время
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="mt-5 px-5">
        <button
          type="button"
          onClick={submit}
          disabled={!canSubmit}
          className="btn-primary"
        >
          {submitting ? (
            "Записываем..."
          ) : (
            <>
              <Sparkles size={18} />
              Подтвердить запись
            </>
          )}
        </button>
        <p className="mt-2 text-center text-[11px] leading-4 text-slate-400">
          Нажимая кнопку, вы соглашаетесь на обработку данных для записи
        </p>
      </div>
    </div>
  );
}

export default function ConfirmPage() {
  return (
    <Suspense
      fallback={
        <div className="px-5 pt-5">
          <div className="skeleton h-5 w-44" />
          <div className="mt-4 skeleton h-36 w-full" />
        </div>
      }
    >
      <ConfirmFlow />
    </Suspense>
  );
}
