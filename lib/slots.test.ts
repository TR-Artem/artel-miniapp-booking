import { describe, expect, it } from "vitest";
import { computeDaySlots } from "./slots";
import { zonedDateTime } from "./time";

const TZ = "Europe/Moscow";
const DATE = "2026-12-01";

function labels(nowMinutes: number, durationMin: number, booked: string[] = []) {
  const now = zonedDateTime(DATE, nowMinutes, TZ);
  const slots = computeDaySlots({
    dateStr: DATE,
    weekday: 1,
    intervals: [{ startMin: 600, endMin: 840 }],
    timeOffs: [],
    durationMin,
    bookedCells: new Set(booked),
    now,
    tz: TZ,
  });
  return slots.map((slot) => slot.label);
}

describe("computeDaySlots", () => {
  it("returns 60-minute slots inside the interval", () => {
    expect(labels(8 * 60, 60)).toEqual([
      "10:00",
      "10:30",
      "11:00",
      "11:30",
      "12:00",
      "12:30",
      "13:00",
    ]);
  });

  it("does not offer slots that overlap a booked cell", () => {
    const booked = [zonedDateTime(DATE, 660, TZ).toISOString()];
    expect(labels(8 * 60, 60, booked)).toEqual([
      "10:00",
      "11:30",
      "12:00",
      "12:30",
      "13:00",
    ]);
  });

  it("occupies three cells for a 90-minute service", () => {
    expect(labels(8 * 60, 90)).toEqual([
      "10:00",
      "10:30",
      "11:00",
      "11:30",
      "12:00",
      "12:30",
    ]);
  });

  it("respects the one-hour lead time", () => {
    expect(labels(9 * 60 + 30, 60)[0]).toBe("10:30");
  });

  it("skips slots that overlap a time off", () => {
    const now = zonedDateTime(DATE, 8 * 60, TZ);
    const slots = computeDaySlots({
      dateStr: DATE,
      weekday: 1,
      intervals: [{ startMin: 600, endMin: 840 }],
      timeOffs: [{ startMin: 600, endMin: 720 }],
      durationMin: 60,
      bookedCells: new Set(),
      now,
      tz: TZ,
    });
    expect(slots.map((slot) => slot.label)).toEqual(["12:00", "12:30", "13:00"]);
  });
});
