"use client";

import Image from "next/image";
import { Check } from "lucide-react";
import { formatDuration, formatPrice } from "@/lib/format";
import { servicePhotoUrl } from "@/lib/service-photos";

type ServiceItem = {
  id: string;
  name: string;
  description: string | null;
  priceKopecks: number;
  durationMin: number;
};

function SelectButton({
  selected,
  name,
  onToggle,
}: {
  selected: boolean;
  name: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      aria-label={selected ? `${name}: выбрано` : `Выбрать ${name}`}
      className={`press inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-all duration-300 ease-soft ${
        selected ? "bg-ink text-surface" : "border border-ink/20 text-ink"
      }`}
    >
      {selected ? (
        <>
          <Check size={15} strokeWidth={2.4} className="animate-pop" />
          Выбрано
        </>
      ) : (
        "Выбрать"
      )}
    </button>
  );
}

export function FeatureCard({
  service,
  selected,
  onToggle,
}: {
  service: ServiceItem;
  selected: boolean;
  onToggle: () => void;
}) {
  const photo = servicePhotoUrl(service.name);

  return (
    <article className="animate-fade-up">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-blush">
        {photo && (
          <Image
            src={photo}
            alt=""
            fill
            unoptimized
            sizes="(max-width: 448px) 100vw, 448px"
            className="object-cover transition-transform duration-700 ease-soft"
          />
        )}
      </div>
      <h2 className="mt-4 font-serif text-[28px] font-medium leading-none text-ink">{service.name}</h2>
      {service.description && (
        <p className="mt-2 text-[14px] leading-snug text-stone-500">{service.description}</p>
      )}
      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-stone-500 tabular-nums">{formatDuration(service.durationMin)}</p>
          <p className="mt-0.5 text-[18px] font-semibold tabular-nums text-ink">
            {formatPrice(service.priceKopecks)}
          </p>
        </div>
        <SelectButton selected={selected} name={service.name} onToggle={onToggle} />
      </div>
    </article>
  );
}

export function ServiceRow({
  service,
  selected,
  onToggle,
}: {
  service: ServiceItem;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <li className="flex items-center gap-4 border-b border-ink/10 py-4 last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="font-serif text-[21px] font-medium leading-tight text-ink">{service.name}</p>
        <p className="mt-1 truncate text-[13px] text-stone-500">
          {service.description} · {formatDuration(service.durationMin)}
        </p>
      </div>
      <p className="shrink-0 text-[15px] font-semibold tabular-nums text-ink">
        {formatPrice(service.priceKopecks)}
      </p>
      <SelectButton selected={selected} name={service.name} onToggle={onToggle} />
    </li>
  );
}
