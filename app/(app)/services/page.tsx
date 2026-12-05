"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api-client";
import { track } from "@/lib/analytics";
import type { AvailabilityResponse, MastersResponse, ServicesResponse } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { SALON_CLOSES_AT } from "@/lib/contacts";
import { SERVICE_TABS, isFeaturedService, tabMatches, type TabId } from "@/lib/service-tabs";
import { haptic, useNativeMainButton } from "@/lib/use-telegram";
import { SalonHeader } from "@/components/SalonHeader";
import { CategoryTabs } from "@/components/ui/CategoryTabs";
import { FeatureCard, ServiceRow } from "@/components/ServiceCard";
import { BottomBar } from "@/components/BottomBar";
import { BookingSheet } from "@/components/BookingSheet";
import { StateCard } from "@/components/ui/StateCard";

const TAB_ITEMS = SERVICE_TABS.map(({ id, label }) => ({ id, label }));

type NextSlot =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "none" }
  | { kind: "today"; label: string }
  | { kind: "later"; weekday: string; label: string };

function statusLine(nextSlot: NextSlot | null): string {
  if (!nextSlot || nextSlot.kind === "loading") return "Смотрим свободное время…";
  if (nextSlot.kind === "today") return `Сегодня свободно с ${nextSlot.label} · до ${SALON_CLOSES_AT}`;
  if (nextSlot.kind === "later") return `Ближайшее окно — ${nextSlot.weekday}, ${nextSlot.label}`;
  if (nextSlot.kind === "none") return "Свободных окон на 14 дней нет";
  return `Запись онлайн · работаем до ${SALON_CLOSES_AT}`;
}

function ServicesSkeleton() {
  return (
    <div className="pb-40">
      <div className="app-top px-5 pb-4 pt-4">
        <div className="skeleton h-9 w-40" />
        <div className="skeleton mt-3 h-4 w-56" />
      </div>
      <div className="flex gap-7 border-b border-ink/10 px-5 py-4">
        {[0, 1, 2].map((item) => (
          <div key={item} className="skeleton h-4 w-20" />
        ))}
      </div>
      <div className="mt-6 space-y-8 px-5">
        {[0, 1].map((item) => (
          <div key={item} className="space-y-3">
            <div className="skeleton aspect-[4/3] w-full" />
            <div className="skeleton h-7 w-2/3" />
            <div className="skeleton h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ServicesFlow() {
  const searchParams = useSearchParams();
  const initialServiceId = searchParams.get("serviceId") ?? "";
  const initialMasterId = searchParams.get("masterId") ?? "";

  const [data, setData] = useState<ServicesResponse | null>(null);
  const [salonId, setSalonId] = useState("");
  const [tab, setTab] = useState<TabId>("all");
  const [selectedId, setSelectedId] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [nextSlot, setNextSlot] = useState<NextSlot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    apiFetch<ServicesResponse>("/api/services")
      .then((response) => {
        if (cancelled) return;
        setData(response);
        const fromUrl = response.services.find((service) => service.id === initialServiceId);
        setSalonId(fromUrl?.salonId ?? response.salons[0]?.id ?? "");
        if (fromUrl) {
          setSelectedId(fromUrl.id);
          setSheetOpen(true);
        }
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
  }, [initialServiceId]);

  useEffect(() => {
    if (!data || !salonId) return;
    const sample = data.services.find((service) => service.salonId === salonId);
    if (!sample) return;

    let cancelled = false;
    setNextSlot({ kind: "loading" });

    (async () => {
      try {
        const masters = await apiFetch<MastersResponse>(`/api/masters?serviceId=${sample.id}`);
        const master = masters.masters[0];
        if (!master) {
          if (!cancelled) setNextSlot({ kind: "none" });
          return;
        }
        const availability = await apiFetch<AvailabilityResponse>(
          `/api/slots?masterId=${master.id}&serviceId=${sample.id}`,
        );
        if (cancelled) return;
        const day = availability.days.find((item) => item.slots.length > 0);
        if (!day) {
          setNextSlot({ kind: "none" });
          return;
        }
        const label = day.slots[0].label;
        if (day === availability.days[0]) {
          setNextSlot({ kind: "today", label });
        } else {
          setNextSlot({ kind: "later", weekday: day.label.split(", ")[0], label });
        }
      } catch {
        if (!cancelled) setNextSlot({ kind: "error" });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [data, salonId]);

  const salons = data?.salons ?? [];
  const salonName = salons.find((salon) => salon.id === salonId)?.name.replace("Астра · ", "") ?? "";

  const visibleServices = useMemo(
    () => data?.services.filter((service) => service.salonId === salonId) ?? [],
    [data, salonId],
  );
  const tabbed = useMemo(
    () => visibleServices.filter((service) => tabMatches(tab, service.name)),
    [visibleServices, tab],
  );
  const featured = tabbed.filter((service) => isFeaturedService(service.name));
  const rest = tabbed.filter((service) => !isFeaturedService(service.name));
  const selected = visibleServices.find((service) => service.id === selectedId);

  function switchSalon() {
    if (!data || salons.length < 2) return;
    const next = salons.find((salon) => salon.id !== salonId);
    if (!next) return;

    const current = data.services.find((service) => service.id === selectedId);
    const sameService = current
      ? data.services.find((service) => service.salonId === next.id && service.name === current.name)
      : undefined;

    setSheetOpen(false);
    setSalonId(next.id);
    setSelectedId(sameService?.id ?? "");
    setTab("all");
  }

  function toggleService(id: string) {
    haptic();
    if (selectedId === id) {
      setSelectedId("");
      return;
    }
    setSelectedId(id);
    const service = visibleServices.find((item) => item.id === id);
    if (service) track("service_selected", { serviceId: service.id, serviceName: service.name });
  }

  const openSheet = useCallback(() => setSheetOpen(true), []);

  const nativeMain = useNativeMainButton({
    text: selected ? `Выбрать мастера и время · ${formatPrice(selected.priceKopecks)}` : "",
    visible: Boolean(selected) && !sheetOpen,
    onClick: openSheet,
  });

  if (loading) return <ServicesSkeleton />;

  if (error || !data) {
    return (
      <div className="app-top px-5 pt-6">
        <div className="card">
          <StateCard
            kind="error"
            compact
            title="Не удалось загрузить услуги"
            text={error || "Попробуйте обновить страницу."}
            action={
              <button type="button" className="btn-secondary w-full" onClick={() => window.location.reload()}>
                Обновить
              </button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="pb-40">
      <SalonHeader
        salonName={salonName}
        status={statusLine(nextSlot)}
        onSwitchSalon={switchSalon}
        switchDisabled={salons.length < 2}
      />

      <div className="sticky top-0 z-20 bg-surface">
        <CategoryTabs items={TAB_ITEMS} value={tab} onChange={setTab} />
      </div>

      <div className="px-5 pt-7">
        {tabbed.length === 0 && (
          <div className="card">
            <StateCard kind="calendar" compact title="В этой категории пока нет услуг" text="Выберите другую категорию." />
          </div>
        )}

        {tab === "all" && featured.length > 0 && (
          <section>
            <p className="label">Популярное</p>
            <div className="no-scrollbar -mx-5 mt-4 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-1">
              {featured.map((service) => (
                <div key={service.id} className="w-[78%] shrink-0 snap-start">
                  <FeatureCard
                    service={service}
                    selected={service.id === selectedId}
                    onToggle={() => toggleService(service.id)}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {tab !== "all" &&
          featured.map((service) => (
            <div key={service.id} className="mb-12">
              <FeatureCard
                service={service}
                selected={service.id === selectedId}
                onToggle={() => toggleService(service.id)}
              />
            </div>
          ))}

        {rest.length > 0 && (
          <section className={tab === "all" && featured.length > 0 ? "mt-12" : ""}>
            {tab === "all" && <p className="label">Все услуги</p>}
            <ul className={tab === "all" ? "mt-2" : ""}>
              {rest.map((service) => (
                <ServiceRow
                  key={service.id}
                  service={service}
                  selected={service.id === selectedId}
                  onToggle={() => toggleService(service.id)}
                />
              ))}
            </ul>
          </section>
        )}
      </div>

      {selected && !sheetOpen && !nativeMain && (
        <BottomBar
          label="Выбрать мастера и время"
          price={formatPrice(selected.priceKopecks)}
          onClick={openSheet}
        />
      )}

      {selected && (
        <BookingSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          service={selected}
          initialMasterId={initialMasterId}
        />
      )}
    </div>
  );
}

export default function ServicesPage() {
  return (
    <Suspense fallback={<ServicesSkeleton />}>
      <ServicesFlow />
    </Suspense>
  );
}
