import { describe, expect, it } from "vitest";

import {
  DURATION_OPTIONS,
  formatUatWhen,
  googleCalendarUrl,
  scenarioProgress,
  splitStartsAt,
  TIME_OPTIONS,
  timeOptions,
  toStartsAt,
} from "../schedule";

describe("schedule helpers", () => {
  it("round-trips local date and time through an ISO UTC instant", () => {
    const iso = toStartsAt("2026-12-05", "14:00");
    expect(iso).toMatch(/Z$/);
    expect(splitStartsAt(iso)).toEqual({ date: "2026-12-05", time: "14:00" });
  });

  it("offers quarter-hour slots and readable durations", () => {
    expect(TIME_OPTIONS[0].value).toBe("06:00");
    expect(TIME_OPTIONS.at(-1)?.value).toBe("21:45");
    expect(timeOptions("22:10").map((o) => o.value)).toContain("22:10");
    expect(timeOptions("10:15")).toBe(TIME_OPTIONS);
    expect(DURATION_OPTIONS.map((o) => o.label)).toContain("1 jam");
    expect(DURATION_OPTIONS.map((o) => o.label)).toContain("45 menit");
  });

  it("formats the weekday and local time", () => {
    const iso = toStartsAt("2026-12-03", "14:00");
    expect(formatUatWhen(iso)).toBe("Kamis, 3 Des 14:00");
  });

  it("builds a Google Calendar link with UTC dates, details and location", () => {
    const url = new URL(
      googleCalendarUrl(
        {
          starts_at: "2026-12-05T07:00:00.000Z",
          ends_at: "2026-12-05T08:00:00.000Z",
          meeting_url: "https://meet.example/abc",
          notes: "Bawa laptop",
        },
        { title: "UAT Sprint 2", stagingUrl: "https://staging.example" }
      )
    );
    expect(url.origin + url.pathname).toBe("https://calendar.google.com/calendar/render");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("text")).toBe("UAT Sprint 2");
    expect(url.searchParams.get("dates")).toBe("20261205T070000Z/20261205T080000Z");
    expect(url.searchParams.get("location")).toBe("https://meet.example/abc");
    expect(url.searchParams.get("details")).toContain("Staging: https://staging.example");
    expect(url.searchParams.get("details")).toContain("Bawa laptop");
  });

  it("omits location without a meeting link", () => {
    const url = new URL(
      googleCalendarUrl(
        {
          starts_at: "2026-12-05T07:00:00Z",
          ends_at: "2026-12-05T08:00:00Z",
          meeting_url: null,
          notes: "",
        },
        { title: "UAT", stagingUrl: null }
      )
    );
    expect(url.searchParams.has("location")).toBe(false);
  });

  it("counts scenario progress", () => {
    const sc = (result: string) => ({ result }) as never;
    expect(scenarioProgress({ scenarios: [sc("passed"), sc("failed"), sc("untested")] })).toEqual({
      total: 3,
      passed: 1,
      failed: 1,
      tested: 2,
      allTested: false,
    });
    expect(scenarioProgress({ scenarios: [] }).allTested).toBe(true);
  });
});
