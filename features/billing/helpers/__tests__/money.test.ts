import { describe, expect, it } from "vitest";

import { computeTotals, formatRupiah, parseRupiahInput, splitByPercent } from "../money";

describe("money helpers (mirror the API)", () => {
  it("formats rupiah with dots", () => {
    expect(formatRupiah(15_000_000)).toBe("Rp 15.000.000");
    expect(formatRupiah(0)).toBe("Rp 0");
  });

  it("parses typed rupiah", () => {
    expect(parseRupiahInput("15.000.000")).toBe(15_000_000);
    expect(parseRupiahInput("Rp 1 500")).toBe(1_500);
    expect(parseRupiahInput("")).toBeNull();
    expect(parseRupiahInput("abc")).toBeNull();
  });

  it("computes PPN on DPP nilai lain like the API", () => {
    expect(computeTotals(20_000_000, true)).toEqual({
      subtotal: 20_000_000,
      dpp: 18_333_333,
      ppn: 2_199_999,
      total: 22_199_999,
    });
    expect(computeTotals(100, false)).toEqual({ subtotal: 100, dpp: 0, ppn: 0, total: 100 });
  });

  it("splits by percent, remainder last", () => {
    expect(splitByPercent(50_000_000, [30, 40, 30])).toEqual([15_000_000, 20_000_000, 15_000_000]);
    expect(splitByPercent(10_000_001, [33, 33, 34])).toEqual([3_300_000, 3_300_000, 3_400_001]);
  });
});
