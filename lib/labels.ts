import type { BookingStatus } from "./types";

export const STATUS_LABELS: Record<BookingStatus, string> = {
  CONFIRMED: "Подтверждена",
  CANCELLED_BY_CLIENT: "Отменена клиентом",
  CANCELLED_BY_ADMIN: "Отменена салоном",
  COMPLETED: "Завершена",
  NO_SHOW: "Не пришёл",
};

export const STATUS_STYLES: Record<BookingStatus, string> = {
  CONFIRMED: "bg-rose-50 text-rose-700 ring-rose-600/10",
  CANCELLED_BY_CLIENT: "bg-stone-100 text-stone-500 ring-stone-500/10",
  CANCELLED_BY_ADMIN: "bg-rose-50 text-rose-600 ring-rose-600/10",
  COMPLETED: "bg-violet-50 text-violet-700 ring-violet-600/10",
  NO_SHOW: "bg-amber-50 text-amber-700 ring-amber-600/10",
};

export const BONUS_LABELS = {
  EARN: "Начисление",
  SPEND: "Списание",
  REFUND: "Возврат",
} as const;
