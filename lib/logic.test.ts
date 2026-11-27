import { describe, expect, it } from "vitest";
import { calcEarned, calcMaxBonus } from "./bonuses";
import { normalizePhone } from "./phone";
import { addDaysToDateString, weekdayIndexMondayFirst } from "./time";

describe("bonuses", () => {
  it("limits spending to 30% of the price", () => {
    expect(calcMaxBonus(350_000)).toBe(1_050);
    expect(calcMaxBonus(999)).toBe(2);
    expect(calcMaxBonus(0)).toBe(0);
  });

  it("earns 5% of the paid amount", () => {
    expect(calcEarned(350_000, 0)).toBe(175);
    expect(calcEarned(350_000, 1_000)).toBe(125);
    expect(calcEarned(100_000, 200)).toBe(40);
  });
});

describe("normalizePhone", () => {
  it("normalizes Russian phone formats", () => {
    expect(normalizePhone("8 999 123-45-67")).toBe("+79991234567");
    expect(normalizePhone("+7 (999) 123-45-67")).toBe("+79991234567");
    expect(normalizePhone("9991234567")).toBe("+79991234567");
  });

  it("rejects incomplete numbers", () => {
    expect(normalizePhone("123")).toBeNull();
    expect(normalizePhone("")).toBeNull();
  });
});

describe("date helpers", () => {
  it("adds days across month boundaries", () => {
    expect(addDaysToDateString("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDaysToDateString("2026-12-01", -1)).toBe("2026-11-30");
  });

  it("counts weekdays from Monday", () => {
    expect(weekdayIndexMondayFirst("2026-11-30")).toBe(0);
    expect(weekdayIndexMondayFirst("2026-12-06")).toBe(6);
  });
});
