export const DISPLAY_TIMEZONE = "Europe/Moscow";

export function formatPrice(kopecks: number): string {
  return `${new Intl.NumberFormat("ru-RU").format(Math.round(kopecks / 100))} ₽`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} мин`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} ч ${rest} мин` : `${hours} ч`;
}

export function formatDateLong(iso: string, tz = DISPLAY_TIMEZONE): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: tz,
    day: "numeric",
    month: "long",
    weekday: "long",
  }).format(new Date(iso));
}

export function formatDateShort(iso: string, tz = DISPLAY_TIMEZONE): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: tz,
    day: "numeric",
    month: "short",
    weekday: "short",
  }).format(new Date(iso));
}

export function formatTime(iso: string, tz = DISPLAY_TIMEZONE): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatDateInput(date: Date, tz = DISPLAY_TIMEZONE): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function plural(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function formatUntil(iso: string, now = Date.now()): string {
  const diffMs = new Date(iso).getTime() - now;
  if (diffMs <= 0) return "Сейчас";
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 1) return "Через несколько минут";
  if (hours < 24) return `Через ${hours} ${plural(hours, "час", "часа", "часов")}`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Завтра";
  return `Через ${days} ${plural(days, "день", "дня", "дней")}`;
}
