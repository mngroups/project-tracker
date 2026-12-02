import { describe, expect, it } from "vitest";

import { isFridayLocal, projectsMissingNote } from "../missing-notes";

const note = (created_at: string) => ({ created_at });
const p = (name: string, status: string, latest_note: { created_at: string } | null) => ({
  id: name,
  name,
  status,
  latest_note,
});
// Fri 27 Nov 2026 10:00 Jakarta = 03:00Z; Mon 23 Nov 00:00 Jakarta = Sun 22 Nov 17:00Z.
const FRIDAY = new Date("2026-11-27T03:00:00Z");

describe("isFridayLocal", () => {
  it("uses the local day, not UTC", () => {
    expect(isFridayLocal(FRIDAY)).toBe(true);
    expect(isFridayLocal(new Date("2026-11-26T20:00:00Z"))).toBe(true); // Fri 03:00 Jakarta
    expect(isFridayLocal(new Date("2026-11-27T17:00:00Z"))).toBe(false); // Sat 00:00 Jakarta
    expect(isFridayLocal(new Date("2026-11-26T02:00:00Z"))).toBe(false);
  });
});

describe("projectsMissingNote", () => {
  it("is empty when it is not Friday", () => {
    expect(
      projectsMissingNote([p("A", "in_progress", null)], new Date("2026-11-26T02:00:00Z"))
    ).toEqual([]);
  });

  it("lists in-progress projects without a note this local week", () => {
    const projects = [
      p("Tanpa catatan", "in_progress", null),
      p("Catatan lama", "in_progress", note("2026-11-22T16:59:00Z")),
      p("Catatan minggu ini", "in_progress", note("2026-11-22T17:00:00Z")),
      p("Selesai", "completed", null),
    ];
    expect(projectsMissingNote(projects, FRIDAY).map((x) => x.name)).toEqual([
      "Tanpa catatan",
      "Catatan lama",
    ]);
  });
});
