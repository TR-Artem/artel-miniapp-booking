"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Clock } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import type { ServicesResponse } from "@/lib/types";
import { formatDuration, formatPrice } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { DemoBadge } from "@/components/DemoBadge";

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

  return (
    <div className="pb-6">
      <PageHeader
        title="Что делаем?"
        subtitle="Выберите услугу"
        backHref="/"
      />

      <div className="mt-2 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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

      <div className="mt-3 space-y-5 px-5">
        {loading &&
          [0, 1, 2].map((item) => (
            <div key={item} className="space-y-2">
              <div className="skeleton h-3 w-20" />
              <div className="skeleton h-20 w-full" />
            </div>
          ))}

        {error && (
          <div className="card text-sm text-rose-600">{error}</div>
        )}

        {!loading &&
          !error &&
          categories.map((category) => (
            <section key={category}>
              <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                {category}
              </h2>
              <div className="space-y-2">
                {visibleServices
                  .filter((service) => service.category === category)
                  .map((service) => (
                    <Link
                      key={service.id}
                      href={`/booking?serviceId=${service.id}`}
                      className="flex items-center justify-between rounded-2xl bg-white p-4 ring-1 ring-slate-900/5 transition active:scale-[0.99]"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink">
                          {service.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {service.description}
                        </p>
                        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-slate-500">
                          <Clock size={12} />
                          {formatDuration(service.durationMin)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 pl-3">
                        <span className="text-sm font-bold text-ink">
                          {formatPrice(service.priceKopecks)}
                        </span>
                        <ChevronRight size={18} className="text-slate-300" />
                      </div>
                    </Link>
                  ))}
              </div>
            </section>
          ))}

        {!loading && !error && visibleServices.length === 0 && (
          <div className="card text-center text-sm text-slate-500">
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
