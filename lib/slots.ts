import { formatInTimeZone } from "date-fns-tz";
import { zonedDateTime } from "./time";

export type Interval = { startMin: number; endMin: number };

export type DaySlotsInput = {
  dateStr: string;
  weekday: number;
  intervals: Interval[];
  timeOffs: Interval[];
  durationMin: number;
  bookedCells: Set<string>;
  now: Date;
  tz: string;
  minLeadMinutes?: number;
  stepMinutes?: number;
};

export type Slot = { startAt: Date; label: string };

export function overlaps(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function computeDaySlots(input: DaySlotsInput): Slot[] {
  const {
    dateStr,
    intervals,
    timeOffs,
    durationMin,
    bookedCells,
    now,
    tz,
    minLeadMinutes = 60,
    stepMinutes = 30,
  } = input;

  if (durationMin <= 0) return [];

  const result: Slot[] = [];
  const earliest = now.getTime() + minLeadMinutes * 60_000;

  for (const interval of intervals) {
    if (interval.endMin <= interval.startMin) continue;

    for (
      let start = interval.startMin;
      start + durationMin <= interval.endMin;
      start += stepMinutes
    ) {
      const end = start + durationMin;

      if (timeOffs.some((off) => overlaps(start, end, off.startMin, off.endMin))) {
        continue;
      }

      const startAt = zonedDateTime(dateStr, start, tz);
      if (startAt.getTime() < earliest) continue;

      let occupied = false;
      for (let cell = start; cell < end; cell += stepMinutes) {
        const cellStart = zonedDateTime(dateStr, cell, tz).toISOString();
        if (bookedCells.has(cellStart)) {
          occupied = true;
          break;
        }
      }
      if (occupied) continue;

      result.push({
        startAt,
        label: formatInTimeZone(startAt, tz, "HH:mm"),
      });
    }
  }

  return result;
}
