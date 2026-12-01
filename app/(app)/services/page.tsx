"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Clock, Droplets, Hand, Scissors, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { track } from "@/lib/analytics";
import type { ServicesResponse } from "@/lib/types";
import { formatDuration, formatPrice } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { DemoBadge } from "@/components/DemoBadge";
import { StepProgress } from "@/components/StepProgress";
import { StateCard } from "@/components/ui/StateCard";
import { servicePhotoUrl } from "@/lib/service-photos";

const CATEGORY_ICONS: Record<string, typeof Scissors> = {
  Волосы: Scissors,
  Ногти: Hand,
  Тело: Droplets,
};

const CATEGORY_TINTS: Record<string, string> = {
  Волосы: "from-rose-100 to-blush text-brand-dark",
  Ногти: "from-amber-100 to-orange-50 text-amber-700",
  Тело: "from-sky-100 to-indigo-50 text-indigo-600",
};

export default function ServicesPage() {
  const [data, setData] = useState<ServicesResponse | null>(null);
  const [salonId, setSalonId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    apiFetch<ServicesResponse>("/api/services")
      .then((response) => {
        if (cancelled) return;
        setData(response);
        setSalonId(response.salons[0]?.id ?? "");
      })
      .catch(() => {
        if (!cancelled) setError("Не удалось загрузить услуги");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const visibleServices = useMemo(
    () => data?.services.filter((service) => service.salonId === salonId) ?? [],
    [data, salonId],
  );

  const categories = useMemo(
    () => [...new Set(visibleServices.map((service) => service.category))],
    [visibleServices],
  );

  let cardIndex = 0;

  return (
    <div className="pb-6">
      <div className="animate-fade-up pt-2">
        <PageHeader title="Что сделаем?" subtitle="Выберите услугу" backHref="/" />
      </div>

      <div className="mt-4">
        <StepProgress current={1} />
      </div>

      <div className="animate-fade-up mt-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {data?.salons.map((salon) => (
          <button
            key={salon.id}
            type="button"
            onClick={() => setSalonId(salon.id)}
            className={`chip ${salonId === salon.id ? "chip-active" : ""}`}
          >
            {salon.name.replace("Астра · ", "")}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-6 px-5">
        {loading &&
          [0, 1].map((item) => (
            <div key={item} className="space-y-2.5">
              <div className="skeleton h-3 w-20" />
              <div className="skeleton h-24 w-full" />
              <div className="skeleton h-24 w-full" />
            </div>
          ))}

        {error && (
          <div className="card">
            <StateCard kind="error" compact title="Не удалось загрузить услуги" text={error} action={
              <button type="button" className="btn-secondary w-full" onClick={() => window.location.reload()}>
                Обновить
              </button>
            } />
          </div>
        )}

        {!loading &&
          !error &&
          categories.map((category) => {
            const Icon = CATEGORY_ICONS[category] ?? Sparkles;
            return (
              <section key={category}>
                <h2 className="label mb-2.5 flex items-center gap-2 px-1">
                  <Icon size={13} className="text-brand" />
                  {category}
                </h2>
                <div className="space-y-2.5">
                  {visibleServices
                    .filter((service) => service.category === category)
                    .map((service) => {
                      const delay = cardIndex * 0.06;
                      cardIndex += 1;
                      return (
                        <Link
                          key={service.id}
                          href={`/booking?serviceId=${service.id}`}
                          onClick={() => track("service_selected", { serviceId: service.id, serviceName: service.name })}
                          className="animate-fade-up press card flex items-center gap-3.5"
                          style={{ animationDelay: `${delay}s` }}
                        >
                          {servicePhotoUrl(service.name) ? (
                            <Image
                              src={servicePhotoUrl(service.name) ?? ""}
                              alt=""
                              width={80}
                              height={80}
                              unoptimized
                              className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-[0_6px_16px_-8px_rgba(43,27,46,0.35)] ring-1 ring-rose-950/5"
                            />
                          ) : (
                            <span
                              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${
                                CATEGORY_TINTS[category] ?? "from-blush to-white text-brand-dark"
                              }`}
                            >
                              <Icon size={22} strokeWidth={1.8} />
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-serif text-[16px] font-semibold text-ink">
                              {service.name}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-stone-500">
                              {service.description}
                            </p>
                            <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-stone-400">
                              <Clock size={11} />
                              {formatDuration(service.durationMin)}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1 pl-1">
                            <span className="font-semibold text-brand-dark">
                              {formatPrice(service.priceKopecks)}
                            </span>
                            <ChevronRight size={16} className="text-stone-400" />
                          </div>
                        </Link>
                      );
                    })}
                </div>
              </section>
            );
          })}

        {!loading && !error && visibleServices.length === 0 && (
          <div className="card text-center text-sm text-stone-500">
            В этом филиале пока нет услуг
          </div>
        )}
      </div>

      <div className="px-5">
        <DemoBadge />
      </div>
    </div>
  );
}
