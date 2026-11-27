import { prisma } from "./prisma";
import { bookingInclude, bookingToMessage } from "./booking-service";
import { sendBookingReminder, telegramConfigured } from "./telegram";

export type ReminderResult = {
  sent: number;
  skipped: number;
  failed: number;
};

export async function sendDueReminders(now = new Date()): Promise<ReminderResult> {
  const from = new Date(now.getTime() + 23 * 3_600_000);
  const to = new Date(now.getTime() + 25 * 3_600_000);

  const bookings = await prisma.booking.findMany({
    where: {
      status: "CONFIRMED",
      reminderSentAt: null,
      startAt: { gte: from, lt: to },
    },
    include: bookingInclude,
    orderBy: { startAt: "asc" },
  });

  const result: ReminderResult = { sent: 0, skipped: 0, failed: 0 };

  for (const booking of bookings) {
    const sent = await sendBookingReminder(bookingToMessage(booking));

    if (sent) {
      await prisma.booking.update({
        where: { id: booking.id },
        data: { reminderSentAt: new Date() },
      });
      result.sent += 1;
    } else if (telegramConfigured()) {
      result.failed += 1;
    } else {
      result.skipped += 1;
    }
  }

  return result;
}
