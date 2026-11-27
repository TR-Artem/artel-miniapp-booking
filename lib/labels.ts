import type { BookingStatus } from "./types";

export const STATUS_LABELS: Record<BookingStatus, string> = {
  CONFIRMED: "Подтверждена",
  CANCELLED_BY_CLIENT: "Отменена клиентом",
  CANCELLED_BY_ADMIN: "Отменена салоном",
  COMPLETED: "Завершена",
  NO_SHOW: "Не пришёл",
};

export const STATUS_STYLES: Record<BookingStatus, string> = {
  CONFIRMED: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  CANCELLED_BY_CLIENT: "bg-slate-100 text-slate-500 ring-slate-500/10",
  CANCELLED_BY_ADMIN: "bg-rose-50 text-rose-600 ring-rose-600/10",
  COMPLETED: "bg-sky-50 text-sky-700 ring-sky-600/10",
  NO_SHOW: "bg-amber-50 text-amber-700 ring-amber-600/10",
};

export const BONUS_LABELS = {
  EARN: "Начисление",
  SPEND: "Списание",
  REFUND: "Возврат",
} as const;
