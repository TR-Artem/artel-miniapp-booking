import { formatInTimeZone } from "date-fns-tz";
import { ru } from "date-fns/locale";
import { prisma } from "./prisma";
import { ApiError } from "./errors";
import { computeDaySlots, overlaps, type Interval } from "./slots";
import {
  addDaysToDateString,
  localDateString,
  localMinutes,
  startOfLocalDayUtc,
  weekdayIndexMondayFirst,
  zonedDateTime,
} from "./time";

export type DayAvailability = {
  date: string;
  label: string;
  slots: { startAt: string; label: string }[];
};

export type Availability = {
  master: {
    id: string;
    name: string;
    specialization: string;
    salon: { id: string; name: string; address: string; timezone: string };
  };
  service: {
    id: string;
    name: string;
    durationMin: number;
    priceKopecks: number;
  };
  days: DayAvailability[];
};

export async function getAvailability(params: {
  masterId: string;
  serviceId: string;
  days?: number;
  now?: Date;
}): Promise<Availability> {
  const { masterId, serviceId, days = 14, now = new Date() } = params;

  const master = await prisma.master.findUnique({
    where: { id: masterId },
    include: {
      salon: true,
      schedules: true,
      timeOffs: true,
      services: { where: { serviceId } },
    },
  });

  if (!master || !master.isActive) {
    throw new ApiError(404, "NOT_FOUND", "Мастер не найден");
  }
  if (master.services.length === 0) {
    throw new ApiError(404, "NOT_FOUND", "Мастер не оказывает эту услугу");
  }

  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service || !service.isActive || service.salonId !== master.salonId) {
    throw new ApiError(404, "NOT_FOUND", "Услуга не найдена");
  }

  const tz = master.salon.timezone;
  const today = localDateString(now, tz);
  const rangeStart = startOfLocalDayUtc(today, tz);
  const rangeEnd = startOfLocalDayUtc(addDaysToDateString(today, days), tz);

  const bookedRows = await prisma.bookingSlot.findMany({
    where: { masterId, startAt: { gte: rangeStart, lt: rangeEnd } },
    select: { startAt: true },
  });
  const bookedCells = new Set(bookedRows.map((row) => row.startAt.toISOString()));

  const result: DayAvailability[] = [];

  for (let index = 0; index < days; index += 1) {
    const dateStr = addDaysToDateString(today, index);
    const weekday = weekdayIndexMondayFirst(dateStr);

    const intervals: Interval[] = master.schedules
      .filter((schedule) => schedule.weekday === weekday)
      .map((schedule) => ({
        startMin: schedule.startMin,
        endMin: schedule.endMin,
      }));

    const dayTimeOffs: Interval[] = master.timeOffs
      .filter((timeOff) => timeOff.date.toISOString().slice(0, 10) === dateStr)
      .map((timeOff) => ({
        startMin: timeOff.startMin,
        endMin: timeOff.endMin,
      }));

    const slots = computeDaySlots({
      dateStr,
      weekday,
      intervals,
      timeOffs: dayTimeOffs,
      durationMin: service.durationMin,
      bookedCells,
      now,
      tz,
    });

    const noon = zonedDateTime(dateStr, 12 * 60, tz);

    result.push({
      date: dateStr,
      label: `${["пн", "вт", "ср", "чт", "пт", "сб", "вс"][weekday]}, ${formatInTimeZone(
        noon,
        tz,
        "d MMM",
        { locale: ru },
      )}`,
      slots: slots.map((slot) => ({
        startAt: slot.startAt.toISOString(),
        label: slot.label,
      })),
    });
  }

  return {
    master: {
      id: master.id,
      name: master.name,
      specialization: master.specialization,
      salon: {
        id: master.salon.id,
        name: master.salon.name,
        address: master.salon.address,
        timezone: master.salon.timezone,
      },
    },
    service: {
      id: service.id,
      name: service.name,
      durationMin: service.durationMin,
      priceKopecks: service.priceKopecks,
    },
    days: result,
  };
}

export async function isSlotOffered(params: {
  masterId: string;
  serviceId: string;
  startAt: Date;
  now?: Date;
}): Promise<boolean> {
  const { masterId, serviceId, startAt, now = new Date() } = params;

  if (Number.isNaN(startAt.getTime())) return false;
  if (startAt.getUTCSeconds() !== 0 || startAt.getUTCMilliseconds() !== 0) {
    return false;
  }
  if (startAt.getUTCMinutes() % 30 !== 0) return false;
  if (startAt.getTime() < now.getTime() + 60 * 60_000) return false;

  const master = await prisma.master.findUnique({
    where: { id: masterId },
    include: {
      salon: true,
      schedules: true,
      timeOffs: true,
      services: { where: { serviceId } },
    },
  });

  if (!master || !master.isActive || master.services.length === 0) return false;

  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service || !service.isActive || service.salonId !== master.salonId) {
    return false;
  }

  const tz = master.salon.timezone;
  const dateStr = localDateString(startAt, tz);
  const minutes = localMinutes(startAt, tz);
  const weekday = weekdayIndexMondayFirst(dateStr);
  const duration = service.durationMin;

  const withinSchedule = master.schedules.some(
    (schedule) =>
      schedule.weekday === weekday &&
      minutes >= schedule.startMin &&
      minutes + duration <= schedule.endMin,
  );
  if (!withinSchedule) return false;

  const insideTimeOff = master.timeOffs.some(
    (timeOff) =>
      timeOff.date.toISOString().slice(0, 10) === dateStr &&
      overlaps(minutes, minutes + duration, timeOff.startMin, timeOff.endMin),
  );

  return !insideTimeOff;
}
