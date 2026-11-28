"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  Clock,
  Gift,
  MapPin,
  Phone,
  Scissors,
  Sparkles,
} from "lucide-react";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { track } from "@/lib/analytics";
import { SALON_PHONE, SALON_PHONE_HREF, mapUrl } from "@/lib/contacts";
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
import { StepProgress } from "@/components/StepProgress";
import { StateCard } from "@/components/ui/StateCard";
import { CircleAlert } from "lucide-react";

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
      track("booking_confirmed", {
        serviceId: context.service.id,
        priceKopecks: context.service.priceKopecks,
        bonusUsed,
      });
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
          <div className="card">
            <StateCard
              kind={loadErrorCode === "UNAUTHORIZED" ? "offline" : "calendar"}
              title={loadErrorCode === "UNAUTHORIZED" ? "Нужен вход" : "Это время уже недоступно"}
              text={loadError}
              action={
                <div className="space-y-2.5">
                  <Link
                    href={serviceId ? `/booking?serviceId=${serviceId}` : "/services"}
                    className="btn-primary"
                  >
                    Выбрать другое время
                  </Link>
                  {loadErrorCode === "UNAUTHORIZED" && (
                    <a href="/api/demo/login?next=/" className="btn-secondary w-full">
                      Войти как демо-клиент
                    </a>
                  )}
                </div>
              }
            />
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="relative overflow-hidden px-5 pb-8 pt-12">
        <span className="pointer-events-none absolute -top-10 left-1/2 h-64 w-64 -translate-x-1/2 animate-drift rounded-full bg-blush blur-3xl" />
        <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
          <span className="ring-burst absolute inset-0 rounded-full bg-brand/25" />
          <span className="animate-scale-in relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-dark shadow-[0_16px_32px_-10px_rgba(184,69,110,0.7)]">
            <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none" stroke="white" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 25 L21 33 L36 16" className="check-draw" />
            </svg>
          </span>
          <Sparkles size={16} className="absolute -right-1 top-1 animate-twinkle text-gold" />
          <Sparkles size={12} className="absolute -left-1 bottom-2 animate-twinkle text-gold" style={{ animationDelay: "1s" }} />
        </div>

        <h1 className="animate-fade-up relative mt-6 text-center font-serif text-[28px] font-semibold text-ink" style={{ animationDelay: "0.5s" }}>
          Вы записаны
        </h1>
        <p className="animate-fade-up relative mt-1.5 text-center text-sm text-stone-500" style={{ animationDelay: "0.6s" }}>
          Ждём вас {formatDateLong(context.startAt)}, в {formatTime(context.startAt)}
        </p>

        <div className="animate-fade-up card relative mt-7 space-y-3 text-sm text-stone-600" style={{ animationDelay: "0.7s" }}>
          <p className="flex items-center gap-2">
            <Scissors size={16} className="text-stone-400" />
            {context.service.name} · {context.master.name}
          </p>
          <p className="flex items-center gap-2">
            <MapPin size={16} className="text-stone-400" />
            <a
              href={mapUrl(context.salon.address)}
              target="_blank"
              rel="noreferrer"
              className="underline-offset-2 hover:underline"
            >
              {context.salon.name}, {context.salon.address}
            </a>
          </p>
          <p className="flex items-center gap-2">
            <Phone size={16} className="text-stone-400" />
            <a href={SALON_PHONE_HREF} className="underline-offset-2 hover:underline">
              {SALON_PHONE}
            </a>
          </p>
          <p className="flex items-center gap-2">
            <Gift size={16} className="text-rose-500" />
            После визита начислим {earned}{" "}
            {plural(earned, "бонус", "бонуса", "бонусов")}
          </p>
        </div>

        <div className="animate-fade-up relative mt-6 space-y-2.5" style={{ animationDelay: "0.8s" }}>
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
      <div className="mt-4">
        <StepProgress current={3} />
      </div>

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
          <p className="flex items-center gap-2 text-sm text-stone-600">
            <Scissors size={15} className="text-stone-400" />
            {context.master.name} · {context.master.specialization}
          </p>
          <p className="flex items-center gap-2 text-sm text-stone-600">
            <CalendarDays size={15} className="text-stone-400" />
            {formatDateLong(context.startAt)}
          </p>
          <p className="flex items-center gap-2 text-sm text-stone-600">
            <Clock size={15} className="text-stone-400" />
            {formatTime(context.startAt)} ·{" "}
            {formatDuration(context.service.durationMin)}
          </p>
          <p className="flex items-center gap-2 text-sm text-stone-600">
            <MapPin size={15} className="text-stone-400" />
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
              <p className="mt-0.5 text-xs text-stone-400">
                Доступно {context.bonusBalance} · можно списать{" "}
                {context.maxBonus} ₽
              </p>
            </div>
            <button
              type="button"
              disabled={context.maxBonus <= 0}
              onClick={() => setBonusOn((value) => !value)}
              className={`relative h-7 w-12 rounded-full transition ${
                bonusOn ? "bg-brand" : "bg-stone-200"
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

          <div className="mt-3 space-y-1.5 border-t border-stone-100 pt-3 text-sm">
            <div className="flex justify-between text-stone-500">
              <span>Стоимость</span>
              <span>{formatPrice(context.service.priceKopecks)}</span>
            </div>
            {bonusUsed > 0 && (
              <div className="flex justify-between text-rose-600">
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
          <div className="animate-scale-in flex items-start gap-3 rounded-2xl bg-rose-50 p-3.5 text-sm text-rose-700 ring-1 ring-rose-200/60">
            <CircleAlert size={18} className="mt-px shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="leading-snug">{submitError}</p>
              {submitError.includes("заняли") && (
                <Link
                  href={`/booking?serviceId=${context.service.id}`}
                  className="mt-1.5 inline-block font-semibold text-brand-dark underline underline-offset-4"
                >
                  Выбрать другое время
                </Link>
              )}
            </div>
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
        <p className="mt-2 text-center text-[11px] leading-4 text-stone-400">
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
