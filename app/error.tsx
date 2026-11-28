"use client";

import { useEffect } from "react";
import { CircleAlert, RotateCcw } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App error", error);
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface px-5">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center ring-1 ring-rose-950/5">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <CircleAlert size={24} />
        </span>
        <h1 className="mt-4 font-serif text-[24px] font-semibold text-ink">
          Что-то пошло не так
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-500">
          Попробуйте обновить экран. Если ошибка повторится — напишите нам.
        </p>
        <button type="button" onClick={reset} className="btn-primary mt-6">
          <RotateCcw size={16} />
          Попробовать снова
        </button>
      </div>
    </div>
  );
}
