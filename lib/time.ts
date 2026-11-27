import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz";
import { ru } from "date-fns/locale";

export const SALON_TIMEZONE = process.env.SALON_TIMEZONE || "Europe/Moscow";

export function localDateString(date: Date, tz = SALON_TIMEZONE): string {
  return formatInTimeZone(date, tz, "yyyy-MM-dd");
}

export function localTimeLabel(date: Date, tz = SALON_TIMEZONE): string {
  return formatInTimeZone(date, tz, "HH:mm");
}

export function localDateLabel(date: Date, tz = SALON_TIMEZONE): string {
  return formatInTimeZone(date, tz, "EEE, d MMM", { locale: ru });
}

export function localMinutes(date: Date, tz = SALON_TIMEZONE): number {
  const zoned = toZonedTime(date, tz);
  return zoned.getHours() * 60 + zoned.getMinutes();
}

export function zonedDateTime(
  dateStr: string,
  minutes: number,
  tz = SALON_TIMEZONE,
): Date {
  const hours = Math.floor(minutes / 60)
    .toString()
    .padStart(2, "0");
  const mins = (minutes % 60).toString().padStart(2, "0");
  return fromZonedTime(`${dateStr}T${hours}:${mins}:00`, tz);
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days, 12, 0, 0));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(
    date.getUTCDate(),
  ).padStart(2, "0")}`;
}

export function weekdayIndexMondayFirst(dateStr: string): number {
  const [year, month, day] = dateStr.split("-").map(Number);
  const jsDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return (jsDay + 6) % 7;
}

export function startOfLocalDayUtc(dateStr: string, tz = SALON_TIMEZONE): Date {
  return fromZonedTime(`${dateStr}T00:00:00`, tz);
}
