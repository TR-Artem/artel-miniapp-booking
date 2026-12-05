"use client";

const STEPS = ["Услуга", "Мастер и время", "Подтверждение"];

export function StepProgress({ current }: { current: 1 | 2 | 3 }) {
  const progress = (current / STEPS.length) * 100;

  return (
    <div className="px-5 pt-1">
      <div className="flex items-center justify-between text-[11px] font-medium">
        {STEPS.map((label, index) => {
          const step = index + 1;
          const done = step < current;
          const active = step === current;
          return (
            <span
              key={label}
              className={`flex items-center gap-1.5 transition-colors duration-500 ${
                active ? "text-brand-dark" : "text-stone-600"
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold transition-colors duration-300 ${
                  active
                    ? "bg-brand text-white"
                    : done
                      ? "bg-blush text-brand-dark"
                      : "bg-stone-100 text-stone-500"
                }`}
              >
                {done ? "✓" : step}
              </span>
              <span className="whitespace-nowrap">{label}</span>
            </span>
          );
        })}
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-stone-200/70">
        <div
          className="h-full bg-brand transition-transform duration-700 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
