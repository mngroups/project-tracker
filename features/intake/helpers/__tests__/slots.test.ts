import { describe, expect, it } from "vitest";

import { groupSlots, slotDayShort, slotLabel, slotRangeLabel, slotTime } from "../slots";

describe("slot labels (WIB)", () => {
  it("formats the time, short day and full label", () => {
    expect(slotTime("2026-12-29T13:00:00+07:00")).toBe("13.00");
    expect(slotDayShort("2026-12-29T13:00:00+07:00")).toBe("Selasa, 29 Des");
    expect(slotLabel("2026-12-29T13:00:00+07:00")).toBe("Selasa, 29 Desember 2026 13.00 WIB");
  });
  it("converts other offsets to WIB, crossing midnight", () => {
    expect(slotLabel("2026-12-29T20:30:00Z")).toBe("Rabu, 30 Desember 2026 03.30 WIB");
  });
  it("returns an unparsable value as is", () => {
    expect(slotTime("nope")).toBe("nope");
    expect(slotDayShort("nope")).toBe("nope");
    expect(slotLabel("nope")).toBe("nope");
    expect(groupSlots(["nope"])).toEqual([]);
  });
  it("groups by WIB date keeping order", () => {
    const groups = groupSlots([
      "2026-12-29T09:00:00+07:00",
      "2026-12-29T13:00:00+07:00",
      "2026-12-30T10:00:00+07:00",
    ]);
    expect(groups.map((g) => [g.label, g.times.length])).toEqual([
      ["Selasa, 29 Des", 2],
      ["Rabu, 30 Des", 1],
    ]);
  });
  it("formats a start-end range in WIB", () => {
    expect(slotRangeLabel("2026-12-29T13:00:00+07:00", "2026-12-29T14:00:00+07:00")).toBe(
      "Selasa, 29 Desember 2026 13.00\u201314.00 WIB"
    );
    expect(slotRangeLabel("2026-12-29T13:00:00+07:00", null)).toBe(
      "Selasa, 29 Desember 2026 13.00 WIB"
    );
    expect(slotRangeLabel("nope", null)).toBe("nope");
  });
});
