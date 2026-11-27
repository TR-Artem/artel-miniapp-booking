import { createHmac, timingSafeEqual } from "crypto";
import { formatDateLong, formatPrice, formatTime } from "./format";

export type TelegramUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
};

export type MessageBooking = {
  clientTelegramId: bigint | number | string;
  serviceName: string;
  masterName: string;
  salonName: string;
  salonAddress: string;
  startAt: Date;
  priceKopecks: number;
  bonusUsed: number;
};

export function telegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

export function validateInitData(
  initData: string,
  botToken: string,
): TelegramUser | null {
  if (!initData || !botToken) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;

  params.delete("hash");
  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const calculated = createHmac("sha256", secret)
    .update(dataCheckString)
    .digest("hex");

  if (calculated.length !== hash.length) return null;
  if (!timingSafeEqual(Buffer.from(calculated), Buffer.from(hash))) return null;

  const authDate = Number(params.get("auth_date"));
  if (!authDate || Date.now() / 1000 - authDate > 86_400) return null;

  try {
    const user = JSON.parse(params.get("user") || "null") as TelegramUser | null;
    if (!user || typeof user.id !== "number") return null;
    return user;
  } catch {
    return null;
  }
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function sendTelegramMessage(
  chatId: bigint | number | string,
  text: string,
  replyMarkup?: Record<string, unknown>,
): Promise<{ ok: boolean; skipped: boolean }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, skipped: true };

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId.toString(),
          text,
          parse_mode: "HTML",
          disable_web_page_preview: true,
          ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
        }),
      },
    );

    if (!response.ok) {
      console.error("Telegram send failed", response.status);
      return { ok: false, skipped: false };
    }
    return { ok: true, skipped: false };
  } catch (error) {
    console.error("Telegram send error", error instanceof Error ? error.message : "unknown");
    return { ok: false, skipped: false };
  }
}

export function bookingConfirmedText(booking: MessageBooking): string {
  const bonusLine =
    booking.bonusUsed > 0 ? `\nБонусы: −${booking.bonusUsed} ₽` : "";

  return [
    "✅ <b>Запись подтверждена</b>",
    "",
    escapeHtml(booking.serviceName),
    `${formatDateLong(booking.startAt.toISOString())}, ${formatTime(booking.startAt.toISOString())}`,
    `Мастер: ${escapeHtml(booking.masterName)}`,
    `Адрес: ${escapeHtml(booking.salonAddress)}`,
    `Стоимость: ${formatPrice(booking.priceKopecks)}${bonusLine}`,
    "",
    "Отменить можно не позднее чем за 3 часа.",
  ].join("\n");
}

export function bookingReminderText(booking: MessageBooking): string {
  return [
    "🔔 <b>Напоминаем: завтра</b>",
    "",
    `${formatTime(booking.startAt.toISOString())} · ${escapeHtml(booking.serviceName)}`,
    `Мастер: ${escapeHtml(booking.masterName)}`,
    `Адрес: ${escapeHtml(booking.salonAddress)}`,
  ].join("\n");
}

export function bookingCancelledText(booking: MessageBooking): string {
  return [
    "❌ <b>Запись отменена</b>",
    "",
    `${formatDateLong(booking.startAt.toISOString())}, ${formatTime(booking.startAt.toISOString())}`,
    escapeHtml(booking.serviceName),
    "Если это ошибка — свяжитесь с салоном.",
  ].join("\n");
}

export function bookingRescheduledText(
  booking: MessageBooking,
  previousStartAt: Date,
): string {
  return [
    "📅 <b>Запись перенесена</b>",
    "",
    `Было: ${formatDateLong(previousStartAt.toISOString())}, ${formatTime(previousStartAt.toISOString())}`,
    `Стало: ${formatDateLong(booking.startAt.toISOString())}, ${formatTime(booking.startAt.toISOString())}`,
    `Мастер: ${escapeHtml(booking.masterName)}`,
  ].join("\n");
}

export async function sendBookingConfirmed(booking: MessageBooking): Promise<boolean> {
  const result = await sendTelegramMessage(
    booking.clientTelegramId,
    bookingConfirmedText(booking),
  );
  return result.ok;
}

export async function sendBookingReminder(booking: MessageBooking): Promise<boolean> {
  const result = await sendTelegramMessage(
    booking.clientTelegramId,
    bookingReminderText(booking),
  );
  return result.ok;
}

export async function sendBookingCancelled(booking: MessageBooking): Promise<boolean> {
  const result = await sendTelegramMessage(
    booking.clientTelegramId,
    bookingCancelledText(booking),
  );
  return result.ok;
}

export async function sendBookingRescheduled(
  booking: MessageBooking,
  previousStartAt: Date,
): Promise<boolean> {
  const result = await sendTelegramMessage(
    booking.clientTelegramId,
    bookingRescheduledText(booking, previousStartAt),
  );
  return result.ok;
}
