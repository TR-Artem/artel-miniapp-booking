"use client";

import { useLayoutEffect, useRef, useState } from "react";

export function CategoryTabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  const refs = useRef(new Map<T, HTMLButtonElement>());
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  useLayoutEffect(() => {
    const node = refs.current.get(value);
    if (node) setIndicator({ left: node.offsetLeft, width: node.offsetWidth });
  }, [value, items]);

  return (
    <div
      role="tablist"
      className="no-scrollbar relative flex gap-7 overflow-x-auto border-b border-ink/10 px-5 [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            ref={(node) => {
              if (node) refs.current.set(item.id, node);
              else refs.current.delete(item.id);
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`shrink-0 whitespace-nowrap py-3.5 text-[15px] transition-colors duration-300 ${
              active ? "font-semibold text-ink" : "font-medium text-stone-500"
            }`}
          >
            {item.label}
          </button>
        );
      })}
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-0 h-[2px] rounded-full bg-clay transition-[transform,width] duration-500 ease-soft"
        style={{ width: indicator.width, transform: `translateX(${indicator.left}px)` }}
      />
    </div>
  );
}
