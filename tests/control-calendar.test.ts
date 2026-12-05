import { afterEach, expect, it, vi } from "vitest";
import {
  addDays,
  addMonths,
  calendarDate,
  calendarWeeks,
  dayKey,
  parseDateTime,
  philippineToday,
} from "../src/components/controls/calendar";

afterEach(() => vi.useRealTimers());

it("preserves a Philippine wall-clock value and rejects impossible dates and times", () => {
  const leap = parseDateTime("2028-02-29T23:59");
  expect(leap && [dayKey(leap.date), leap.hour, leap.minute]).toEqual([
    "2028-02-29",
    23,
    59,
  ]);
  for (const invalid of [
    "2027-02-29T12:00",
    "2026-04-31T12:00",
    "2026-00-20T12:00",
    "2026-13-01T12:00",
    "2026-12-00T12:00",
    "2026-12-01T24:00",
    "2026-12-01T12:60",
    "0000-01-01T00:00",
    "2026-12-01T12:00Z",
    "",
  ])
    expect(parseDateTime(invalid)).toBeNull();
  expect(dayKey(parseDateTime("0001-01-01T00:00")!.date)).toBe("0001-01-01");
});

it("moves across month and year boundaries without overflowing into a different month", () => {
  expect(dayKey(addMonths(calendarDate(2028, 0, 31), 1))).toBe("2028-02-29");
  expect(dayKey(addMonths(calendarDate(2028, 1, 29), 12))).toBe("2029-02-28");
  expect(dayKey(addMonths(calendarDate(2026, 0, 31), -1))).toBe("2025-12-31");
  expect(dayKey(addDays(calendarDate(2026, 11, 31), 1))).toBe("2027-01-01");
});

it("gives a contiguous six-week grid with no duplicated days", () => {
  const days = calendarWeeks(calendarDate(2026, 11, 1)).flat();
  expect(days).toHaveLength(42);
  expect(days[0].getUTCDay()).toBe(0);
  expect(new Set(days.map(dayKey)).size).toBe(42);
  expect(days.filter((date) => date.getUTCMonth() === 11)).toHaveLength(31);
  expect(
    days.every(
      (date, index) =>
        !index || date.getTime() - days[index - 1].getTime() === 86400000,
    ),
  ).toBe(true);
});

it("uses the Philippine date at the UTC day boundary", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-06T15:59:59Z"));
  expect(dayKey(philippineToday())).toBe("2026-12-06");
  vi.setSystemTime(new Date("2026-12-06T16:00:00Z"));
  expect(dayKey(philippineToday())).toBe("2026-12-07");
});
