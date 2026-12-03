import { describe, expect, it } from "vitest";

import {
  formatDateTime,
  formatDay,
  isSameLocalDay,
  localHour,
  localToday,
  weekStartLocal,
} from "../datetime";

// Dates built with local constructors, so the assertions hold in any zone.
const at = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min);

describe("datetime (viewer-local)", () => {
  it("formats an instant in the local zone", () => {
    expect(formatDateTime(at(2026, 10, 1, 14, 30))).toBe("1 Okt 2026, 14:30");
    expect(formatDateTime(at(2026, 10, 1, 14, 30), "HH:mm")).toBe("14:30");
    expect(formatDateTime(at(2026, 10, 1, 14, 30).toISOString(), "HH:mm")).toBe("14:30");
  });

  it("formats the local day", () => {
    expect(formatDay(at(2026, 11, 20, 23, 59))).toBe("2026-11-20");
    expect(formatDay(at(2026, 11, 20, 0, 1))).toBe("2026-11-20");
  });

  it("returns today in the local zone", () => {
    expect(localToday(at(2026, 12, 2, 23, 30))).toBe("2026-12-02");
    expect(localToday()).toBe(formatDay(new Date()));
  });

  it("compares local days", () => {
    expect(isSameLocalDay(at(2026, 11, 20, 0, 5), at(2026, 11, 20, 23, 55))).toBe(true);
    expect(isSameLocalDay(at(2026, 11, 20, 23, 55), at(2026, 11, 21, 0, 5))).toBe(false);
  });

  it("returns the local hour", () => {
    expect(localHour(at(2026, 11, 20, 7, 59))).toBe(7);
    expect(localHour()).toBe(new Date().getHours());
  });

  it("returns the local Monday of the week", () => {
    expect(weekStartLocal(at(2026, 11, 27, 10))).toEqual(at(2026, 11, 23));
    expect(weekStartLocal(at(2026, 11, 23, 0, 0))).toEqual(at(2026, 11, 23));
    expect(weekStartLocal(at(2026, 11, 29, 23, 0))).toEqual(at(2026, 11, 23));
    expect(weekStartLocal()).toBeInstanceOf(Date);
  });
});
