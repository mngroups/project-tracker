import { describe, expect, it } from "vitest";

import { dayGroupLabel, relativeTime } from "../relative-time";

const now = new Date("2026-11-20T10:00:00Z"); // 17:00 Jakarta (local)
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
const S = 1000;
const M = 60 * S;
const H = 60 * M;
const D = 24 * H;

describe("relativeTime", () => {
  it.each([
    [59 * S, "baru saja"],
    [60 * S, "1 menit lalu"],
    [59 * M, "59 menit lalu"],
    [60 * M, "1 jam lalu"],
    [23 * H, "23 jam lalu"],
    [24 * H, "kemarin"],
    [2 * D, "2 hari lalu"],
    [6 * D, "6 hari lalu"],
    [7 * D, "13 Nov 2026"],
  ])("%i ms", (diff, expected) => {
    expect(relativeTime(ago(diff), now)).toBe(expected);
  });

  it("treats the future as just now", () => {
    expect(relativeTime(new Date(now.getTime() + H).toISOString(), now)).toBe("baru saja");
  });

  it("defaults now", () => {
    expect(relativeTime(new Date().toISOString())).toBe("baru saja");
  });
});

describe("dayGroupLabel", () => {
  it("labels today, yesterday and older days in the local zone", () => {
    expect(dayGroupLabel("2026-11-20T01:00:00Z", now)).toBe("Hari ini");
    expect(dayGroupLabel("2026-11-19T10:00:00Z", now)).toBe("Kemarin");
    expect(dayGroupLabel("2026-11-19T16:59:00Z", now)).toBe("Kemarin"); // 23:59 Jakarta on the 19th
    expect(dayGroupLabel("2026-11-19T17:00:00Z", now)).toBe("Hari ini"); // 00:00 Jakarta on the 20th
    expect(dayGroupLabel("2026-11-12T10:00:00Z", now)).toBe("Kamis, 12 Nov");
    expect(dayGroupLabel("2026-11-18T10:00:00Z", now)).toBe("Rabu, 18 Nov");
    expect(dayGroupLabel("2026-11-15T10:00:00Z", now)).toBe("Minggu, 15 Nov");
    expect(dayGroupLabel("2026-11-14T10:00:00Z", now)).toBe("Sabtu, 14 Nov");
    expect(dayGroupLabel("2026-11-16T10:00:00Z", now)).toBe("Senin, 16 Nov");
    expect(dayGroupLabel("2026-11-17T10:00:00Z", now)).toBe("Selasa, 17 Nov");
    expect(dayGroupLabel("2026-11-13T10:00:00Z", now)).toBe("Jumat, 13 Nov");
  });
  it("defaults now", () => {
    expect(dayGroupLabel(new Date().toISOString())).toBe("Hari ini");
  });
});
