import { describe, expect, it } from "vitest";

import { greeting } from "../greeting";

// Local clock time (tests run in Asia/Jakarta, see vitest.setup.tsx).
const at = (h: number, m: number) => new Date(2026, 10, 20, h, m);

describe("greeting", () => {
  it.each([
    [10, 59, "Selamat pagi"],
    [11, 0, "Selamat siang"],
    [14, 59, "Selamat siang"],
    [15, 0, "Selamat sore"],
    [17, 59, "Selamat sore"],
    [18, 0, "Selamat malam"],
    [2, 0, "Selamat pagi"],
  ])("%i:%i local", (h, m, expected) => {
    expect(greeting(at(h, m))).toBe(expected);
  });
  it("defaults now", () => {
    expect(greeting()).toMatch(/^Selamat /);
  });
});
