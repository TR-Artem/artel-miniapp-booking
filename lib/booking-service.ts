import { Prisma, type Client } from "@prisma/client";
import { prisma } from "./prisma";
import { ApiError } from "./errors";
import { calcEarned, calcMaxBonus } from "./bonuses";
import { isSlotOffered } from "./availability";
import { normalizePhone } from "./phone";
import {
  bookingReminderText,
  sendBookingCancelled,
  sendBookingConfirmed,
  sendBookingRescheduled,
  sendTelegramMessage,
  type MessageBooking,
} from "./telegram";

export const bookingInclude = {
  service: true,
  master: { include: { salon: true } },
  client: true,
} satisfies Prisma.BookingInclude;

export type BookingWithDetails = Prisma.BookingGetPayload<{
  include: typeof bookingInclude;
}>;

export type BookingDto = {
  id: string;
  startAt: string;
  endAt: string;
  status: string;
  priceKopecks: number;
  bonusUsed: number;
  bonusEarned: number;
  clientName: string;
  clientPhone: string;
  service: {
    id: string;
    name: string;
    durationMin: number;
    priceKopecks: number;
  };
  master: { id: string; name: string; specialization: string; photoUrl: string | null };
  salon: { id: string; name: string; address: string };
};

export function bookingToMessage(booking: BookingWithDetails): MessageBooking {
  return {
    clientTelegramId: booking.client.telegramId,
    serviceName: booking.service.name,
    masterName: booking.master.name,
    salonName: booking.master.salon.name,
    salonAddress: booking.master.salon.address,
    startAt: booking.startAt,
    priceKopecks: booking.priceKopecks,
    bonusUsed: booking.bonusUsed,
  };
}

export function toBookingDto(booking: BookingWithDetails): BookingDto {
  return {
    id: booking.id,
    startAt: booking.startAt.toISOString(),
    endAt: booking.endAt.toISOString(),
    status: booking.status,
    priceKopecks: booking.priceKopecks,
    bonusUsed: booking.bonusUsed,
    bonusEarned: booking.bonusEarned,
    clientName: booking.clientName,
    clientPhone: booking.clientPhone,
    service: {
      id: booking.service.id,
      name: booking.service.name,
      durationMin: booking.service.durationMin,
      priceKopecks: booking.service.priceKopecks,
    },
    master: {
      id: booking.master.id,
      name: booking.master.name,
      specialization: booking.master.specialization,
      photoUrl: booking.master.photoUrl,
    },
    salon: {
      id: booking.master.salon.id,
      name: booking.master.salon.name,
      address: booking.master.salon.address,
    },
  };
}

export function cellStarts(startAt: Date, durationMin: number): Date[] {
  const cells: Date[] = [];
  for (let offset = 0; offset < durationMin; offset += 30) {
    cells.push(new Date(startAt.getTime() + offset * 60_000));
  }
  return cells;
}

function assertSlotShape(startAt: Date, durationMin: number, now = new Date()): void {
  if (Number.isNaN(startAt.getTime())) {
    throw new ApiError(400, "VALIDATION", "Некорректная дата и время");
  }
  if (
    startAt.getUTCSeconds() !== 0 ||
    startAt.getUTCMilliseconds() !== 0 ||
    startAt.getUTCMinutes() % 30 !== 0
  ) {
    throw new ApiError(400, "VALIDATION", "Время должно быть кратно 30 минутам");
  }
  if (durationMin <= 0) {
    throw new ApiError(422, "SLOT_UNAVAILABLE", "Некорректная длительность услуги");
  }
  if (startAt.getTime() < now.getTime() + 60 * 60_000) {
    throw new ApiError(
      422,
      "SLOT_IN_PAST",
      "Записаться можно не позднее чем за час до визита",
    );
  }
}

async function getBookingById(id: string): Promise<BookingWithDetails> {
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: bookingInclude,
  });
  if (!booking) throw new ApiError(404, "NOT_FOUND", "Запись не найдена");
  return booking;
}

async function slotCellsFree(params: {
  masterId: string;
  startAt: Date;
  durationMin: number;
  excludeBookingId?: string;
}): Promise<boolean> {
  const cells = cellStarts(params.startAt, params.durationMin);
  const count = await prisma.bookingSlot.count({
    where: {
      masterId: params.masterId,
      startAt: { in: cells },
      ...(params.excludeBookingId
        ? { bookingId: { not: params.excludeBookingId } }
        : {}),
    },
  });
  return count === 0;
}

export type CreateBookingInput = {
  serviceId: string;
  masterId: string;
  startAt: string;
  clientName: string;
  clientPhone: string;
  bonusUsed?: number;
};

export async function createBooking(
  client: Client,
  input: CreateBookingInput,
): Promise<{ booking: BookingWithDetails; created: boolean }> {
  const service = await prisma.service.findUnique({
    where: { id: input.serviceId },
  });
  const master = await prisma.master.findUnique({
    where: { id: input.masterId },
    include: { salon: true },
  });

  if (
    !service ||
    !service.isActive ||
    !master ||
    !master.isActive ||
    service.salonId !== master.salonId
  ) {
    throw new ApiError(404, "NOT_FOUND", "Услуга или мастер не найдены");
  }

  const link = await prisma.masterService.findUnique({
    where: {
      masterId_serviceId: { masterId: input.masterId, serviceId: input.serviceId },
    },
  });
  if (!link) {
    throw new ApiError(404, "NOT_FOUND", "Мастер не оказывает эту услугу");
  }

  const startAt = new Date(input.startAt);
  assertSlotShape(startAt, service.durationMin);

  const name = input.clientName.trim();
  if (name.length < 2 || name.length > 50) {
    throw new ApiError(400, "VALIDATION", "Укажите имя от 2 до 50 символов");
  }

  const phone = normalizePhone(input.clientPhone);
  if (!phone) {
    throw new ApiError(400, "VALIDATION", "Укажите телефон в формате +7 999 123-45-67");
  }

  const bonusUsed = Math.floor(input.bonusUsed ?? 0);
  if (bonusUsed < 0) {
    throw new ApiError(400, "VALIDATION", "Бонусы не могут быть отрицательными");
  }

  const maxBonus = calcMaxBonus(service.priceKopecks);
  if (bonusUsed > maxBonus) {
    throw new ApiError(422, "BONUS_LIMIT", `Можно списать не больше ${maxBonus} ₽`);
  }
  if (bonusUsed > client.bonusBalance) {
    throw new ApiError(422, "BONUS_INSUFFICIENT", "Недостаточно бонусов");
  }

  const existing = await prisma.booking.findFirst({
    where: {
      clientId: client.id,
      masterId: input.masterId,
      serviceId: input.serviceId,
      startAt,
      status: "CONFIRMED",
    },
    include: bookingInclude,
  });
  if (existing) {
    return { booking: existing, created: false };
  }

  const offered = await isSlotOffered({
    masterId: input.masterId,
    serviceId: input.serviceId,
    startAt,
  });
  if (!offered) {
    throw new ApiError(422, "SLOT_UNAVAILABLE", "Это время недоступно. Выберите другое.");
  }

  const free = await slotCellsFree({
    masterId: input.masterId,
    startAt,
    durationMin: service.durationMin,
  });
  if (!free) {
    throw new ApiError(409, "SLOT_TAKEN", "Это время только что заняли. Выберите другое.");
  }

  const endAt = new Date(startAt.getTime() + service.durationMin * 60_000);
  const cells = cellStarts(startAt, service.durationMin);

  let bookingId: string;
  try {
    bookingId = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          clientId: client.id,
          masterId: input.masterId,
          serviceId: input.serviceId,
          startAt,
          endAt,
          status: "CONFIRMED",
          priceKopecks: service.priceKopecks,
          bonusUsed,
          clientName: name,
          clientPhone: phone,
        },
      });

      await tx.bookingSlot.createMany({
        data: cells.map((cell) => ({
          masterId: input.masterId,
          startAt: cell,
          bookingId: created.id,
        })),
      });

      if (bonusUsed > 0) {
        const updated = await tx.client.updateMany({
          where: { id: client.id, bonusBalance: { gte: bonusUsed } },
          data: { bonusBalance: { decrement: bonusUsed } },
        });
        if (updated.count === 0) {
          throw new ApiError(422, "BONUS_INSUFFICIENT", "Недостаточно бонусов");
        }
        await tx.bonusTransaction.create({
          data: {
            clientId: client.id,
            bookingId: created.id,
            amount: -bonusUsed,
            type: "SPEND",
          },
        });
      }

      if (client.phone !== phone) {
        await tx.client.update({
          where: { id: client.id },
          data: { phone },
        });
      }

      return created.id;
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(
        409,
        "SLOT_TAKEN",
        "Это время только что заняли. Выберите другое.",
      );
    }
    throw error;
  }

  const booking = await getBookingById(bookingId);

  if (booking.client.telegramId !== BigInt(0)) {
    await sendBookingConfirmed(bookingToMessage(booking)).catch(() => false);
  }

  return { booking, created: true };
}

export type CancelActor =
  | { type: "CLIENT"; clientId: string }
  | { type: "ADMIN" };

export async function cancelBooking(
  bookingId: string,
  actor: CancelActor,
): Promise<BookingWithDetails> {
  const booking = await getBookingById(bookingId);

  if (actor.type === "CLIENT" && booking.clientId !== actor.clientId) {
    throw new ApiError(403, "FORBIDDEN", "Это чужая запись");
  }
  if (booking.status !== "CONFIRMED") {
    throw new ApiError(409, "INVALID_STATUS", "Эту запись уже нельзя отменить");
  }

  if (actor.type === "CLIENT") {
    const hoursLeft = (booking.startAt.getTime() - Date.now()) / 3_600_000;
    if (hoursLeft < 3) {
      throw new ApiError(
        403,
        "FORBIDDEN",
        "Отменить можно не позднее чем за 3 часа до визита",
      );
    }
  }

  const nextStatus =
    actor.type === "CLIENT" ? "CANCELLED_BY_CLIENT" : "CANCELLED_BY_ADMIN";

  await prisma.$transaction(async (tx) => {
    await tx.bookingSlot.deleteMany({ where: { bookingId } });
    await tx.booking.update({
      where: { id: bookingId },
      data: { status: nextStatus, cancelledAt: new Date() },
    });

    if (booking.bonusUsed > 0) {
      await tx.client.update({
        where: { id: booking.clientId },
        data: { bonusBalance: { increment: booking.bonusUsed } },
      });
      await tx.bonusTransaction.create({
        data: {
          clientId: booking.clientId,
          bookingId,
          amount: booking.bonusUsed,
          type: "REFUND",
        },
      });
    }
  });

  const updated = await getBookingById(bookingId);

  if (actor.type === "ADMIN") {
    await sendBookingCancelled(bookingToMessage(updated)).catch(() => false);
  }

  return updated;
}

export type RescheduleActor =
  | { type: "CLIENT"; clientId: string }
  | { type: "ADMIN" };

export async function rescheduleBooking(
  bookingId: string,
  newStartIso: string,
  actor: RescheduleActor = { type: "ADMIN" },
): Promise<BookingWithDetails> {
  const booking = await getBookingById(bookingId);
  if (booking.status !== "CONFIRMED") {
    throw new ApiError(409, "INVALID_STATUS", "Перенести можно только активную запись");
  }

  if (actor.type === "CLIENT") {
    if (booking.clientId !== actor.clientId) {
      throw new ApiError(403, "FORBIDDEN", "Это чужая запись");
    }
    const hoursLeft = (booking.startAt.getTime() - Date.now()) / 3_600_000;
    if (hoursLeft < 3) {
      throw new ApiError(
        403,
        "FORBIDDEN",
        "Перенести можно не позднее чем за 3 часа до визита",
      );
    }
  }

  const newStart = new Date(newStartIso);
  assertSlotShape(newStart, booking.service.durationMin);

  const offered = await isSlotOffered({
    masterId: booking.masterId,
    serviceId: booking.serviceId,
    startAt: newStart,
  });
  if (!offered) {
    throw new ApiError(422, "SLOT_UNAVAILABLE", "Это время недоступно. Выберите другое.");
  }

  const free = await slotCellsFree({
    masterId: booking.masterId,
    startAt: newStart,
    durationMin: booking.service.durationMin,
    excludeBookingId: bookingId,
  });
  if (!free) {
    throw new ApiError(409, "SLOT_TAKEN", "Это время уже занято");
  }

  const previousStart = booking.startAt;
  const newEnd = new Date(newStart.getTime() + booking.service.durationMin * 60_000);
  const cells = cellStarts(newStart, booking.service.durationMin);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.bookingSlot.deleteMany({ where: { bookingId } });
      await tx.booking.update({
        where: { id: bookingId },
        data: { startAt: newStart, endAt: newEnd },
      });
      await tx.bookingSlot.createMany({
        data: cells.map((cell) => ({
          masterId: booking.masterId,
          startAt: cell,
          bookingId,
        })),
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(409, "SLOT_TAKEN", "Это время уже занято");
    }
    throw error;
  }

  const updated = await getBookingById(bookingId);
  await sendBookingRescheduled(bookingToMessage(updated), previousStart).catch(
    () => false,
  );

  return updated;
}

export async function completeBooking(
  bookingId: string,
): Promise<{ booking: BookingWithDetails; bonusEarned: number }> {
  const booking = await getBookingById(bookingId);
  if (booking.status !== "CONFIRMED") {
    throw new ApiError(409, "INVALID_STATUS", "Завершить можно только активную запись");
  }

  const bonusEarned = calcEarned(booking.priceKopecks, booking.bonusUsed);

  await prisma.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: bookingId },
      data: { status: "COMPLETED", bonusEarned },
    });

    if (bonusEarned > 0) {
      await tx.client.update({
        where: { id: booking.clientId },
        data: { bonusBalance: { increment: bonusEarned } },
      });
      await tx.bonusTransaction.create({
        data: {
          clientId: booking.clientId,
          bookingId,
          amount: bonusEarned,
          type: "EARN",
        },
      });
    }
  });

  return { booking: await getBookingById(bookingId), bonusEarned };
}

const lastManualReminder = new Map<string, number>();

export async function sendReminderNow(
  bookingId: string,
): Promise<{ sent: boolean; skipped: boolean }> {
  const booking = await getBookingById(bookingId);
  if (booking.status !== "CONFIRMED") {
    throw new ApiError(409, "INVALID_STATUS", "Напоминание доступно только для активной записи");
  }

  const last = lastManualReminder.get(bookingId) ?? 0;
  if (Date.now() - last < 60_000) {
    throw new ApiError(429, "RATE_LIMITED", "Напоминание уже отправлено. Подождите минуту.");
  }

  const result = await sendTelegramMessage(
    booking.client.telegramId,
    bookingReminderText(bookingToMessage(booking)),
  );
  if (result.skipped) {
    return { sent: false, skipped: true };
  }
  if (result.ok) {
    lastManualReminder.set(bookingId, Date.now());
    await prisma.booking.update({
      where: { id: bookingId },
      data: { reminderSentAt: new Date() },
    });
  }
  return { sent: result.ok, skipped: false };
}

export async function getBookingContext(params: {
  client: Client;
  serviceId: string;
  masterId: string;
  startAt: string;
}) {
  const { client, serviceId, masterId, startAt: startAtIso } = params;

  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  const master = await prisma.master.findUnique({
    where: { id: masterId },
    include: { salon: true },
  });

  if (
    !service ||
    !service.isActive ||
    !master ||
    !master.isActive ||
    service.salonId !== master.salonId
  ) {
    throw new ApiError(404, "NOT_FOUND", "Услуга или мастер не найдены");
  }

  const startAt = new Date(startAtIso);
  assertSlotShape(startAt, service.durationMin);

  const offered = await isSlotOffered({ masterId, serviceId, startAt });
  if (!offered) {
    throw new ApiError(422, "SLOT_UNAVAILABLE", "Это время уже недоступно");
  }

  const free = await slotCellsFree({
    masterId,
    startAt,
    durationMin: service.durationMin,
  });
  if (!free) {
    throw new ApiError(409, "SLOT_TAKEN", "Это время уже заняли");
  }

  const maxBonus = Math.min(client.bonusBalance, calcMaxBonus(service.priceKopecks));

  return {
    service: {
      id: service.id,
      name: service.name,
      durationMin: service.durationMin,
      priceKopecks: service.priceKopecks,
    },
    master: {
      id: master.id,
      name: master.name,
      specialization: master.specialization,
      photoUrl: master.photoUrl,
    },
    salon: {
      id: master.salon.id,
      name: master.salon.name,
      address: master.salon.address,
    },
    startAt: startAt.toISOString(),
    endAt: new Date(startAt.getTime() + service.durationMin * 60_000).toISOString(),
    maxBonus,
    bonusBalance: client.bonusBalance,
    client: {
      name: client.firstName,
      phone: client.phone ?? "",
    },
  };
}
