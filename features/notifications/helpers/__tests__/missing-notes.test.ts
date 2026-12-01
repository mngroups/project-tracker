import { describe, expect, it } from "vitest";

import { isFridayWita, projectsMissingNote } from "../missing-notes";

const note = (created_at: string) => ({ created_at });
const p = (name: string, status: string, latest_note: { created_at: string } | null) => ({
  id: name,
  name,
  status,
  latest_note,
});
// Fri 27 Nov 2026 10:00 WITA = 02:00Z; Mon 23 Nov 00:00 WITA = Sun 22 Nov 16:00Z.
const FRIDAY = new Date("2026-11-27T02:00:00Z");

describe("isFridayWita", () => {
  it("uses the WITA day, not UTC", () => {
    expect(isFridayWita(FRIDAY)).toBe(true);
    expect(isFridayWita(new Date("2026-11-26T20:00:00Z"))).toBe(true); // Fri 04:00 WITA
    expect(isFridayWita(new Date("2026-11-27T17:00:00Z"))).toBe(false); // Sat 01:00 WITA
    expect(isFridayWita(new Date("2026-11-26T02:00:00Z"))).toBe(false);
  });
});

describe("projectsMissingNote", () => {
  it("is empty when it is not Friday", () => {
    expect(
      projectsMissingNote([p("A", "in_progress", null)], new Date("2026-11-26T02:00:00Z"))
    ).toEqual([]);
  });

  it("lists in-progress projects without a note this WITA week", () => {
    const projects = [
      p("Tanpa catatan", "in_progress", null),
      p("Catatan lama", "in_progress", note("2026-11-22T15:59:00Z")),
      p("Catatan minggu ini", "in_progress", note("2026-11-22T16:00:00Z")),
      p("Selesai", "completed", null),
    ];
    expect(projectsMissingNote(projects, FRIDAY).map((x) => x.name)).toEqual([
      "Tanpa catatan",
      "Catatan lama",
    ]);
  });
});
