import { describe, expect, it } from "vitest";

import type { ActivityItem } from "../../schema";
import { actorLabel, describeActivity } from "../describe-activity";

const make = (over: Partial<ActivityItem>): ActivityItem => ({
  id: "a1",
  type: "task_completed",
  actor_id: "u1",
  actor_name: "Rina Novita",
  actor_role: "pm",
  created_at: "2026-11-20T02:00:00Z",
  is_new: false,
  milestone_id: null,
  payload: {},
  count: 1,
  children: [],
  ...over,
});

describe("describeActivity", () => {
  it.each([
    [{ type: "task_completed", payload: { title: "Login" } }, "menyelesaikan “Login”"],
    [
      { type: "task_completed", count: 3, payload: { milestone_title: "Desain UI" } },
      "menyelesaikan 3 task di Desain UI",
    ],
    [{ type: "task_completed", count: 3 }, "menyelesaikan 3 task"],
    [{ type: "task_reopened", payload: { title: "Login" } }, "membuka kembali “Login”"],
    [
      { type: "milestone_submitted", payload: { title: "Desain" } },
      "mengajukan persetujuan “Desain”",
    ],
    [{ type: "milestone_approved", payload: { title: "Discovery" } }, "menyetujui “Discovery”"],
    [
      { type: "milestone_completed", payload: { title: "Desain" } },
      "menyelesaikan milestone “Desain”",
    ],
    [
      { type: "milestone_reopened", payload: { title: "Desain" } },
      "membuka lagi milestone “Desain”",
    ],
    [{ type: "milestone_changes_requested", payload: { title: "X" } }, "meminta revisi “X”"],
    [{ type: "milestone_started", payload: { title: "Desain" } }, "memulai “Desain”"],
    [{ type: "file_uploaded", payload: { file_name: "a.pdf" } }, "mengunggah a.pdf"],
    [{ type: "note_posted", payload: { excerpt: "hi" } }, "menulis catatan"],
    [
      { type: "project_status_changed", payload: { to: "in_progress" } },
      "mengubah status menjadi Berjalan",
    ],
    [
      { type: "project_health_changed", payload: { to: "at_risk" } },
      "mengubah kondisi menjadi Berisiko",
    ],
    [
      { type: "target_date_changed", payload: { to: "2026-12-12" } },
      "mengubah target menjadi 12 Des 2026",
    ],
    [
      { type: "project_created_from_intake", payload: { company_name: "PT Uji" } },
      "membuat project dari calon project",
    ],
    [{ type: "uat_scheduled", payload: { title: "Dev" } }, "menjadwalkan UAT “Dev”"],
    [
      { type: "uat_scenario_failed", payload: { title: "Login" } },
      "menandai skenario “Login” gagal",
    ],
    [
      { type: "uat_completed", payload: { title: "Dev", result: "passed" } },
      "menyelesaikan UAT “Dev”",
    ],
    [
      { type: "uat_completed", payload: { title: "Dev", result: "failed" } },
      "menyelesaikan UAT “Dev” dengan temuan",
    ],
    [
      { type: "invoice_issued", payload: { number: "INV/2026/001", total: 1500000 } },
      "menerbitkan invoice INV/2026/001 senilai Rp 1.500.000",
    ],
    [
      { type: "invoice_voided", payload: { number: "INV/2026/001" } },
      "membatalkan invoice INV/2026/001",
    ],
    [
      { type: "invoice_payment_recorded", payload: { number: "INV/2026/001", amount: 500000 } },
      "mencatat pembayaran Rp 500.000 untuk invoice INV/2026/001",
    ],
  ] as [Partial<ActivityItem>, string][])("%j", (over, expected) => {
    expect(describeActivity(make(over), "other")).toBe(expected);
  });

  it("falls back for unknown payload values", () => {
    expect(describeActivity(make({ type: "milestone_started" }), "x")).toBe("memulai “”");
    expect(
      describeActivity(make({ type: "project_status_changed", payload: { to: "zz" } }), "x")
    ).toBe("mengubah status menjadi zz");
  });
});

describe("actorLabel", () => {
  it("is Anda for the viewer", () => {
    expect(actorLabel(make({}), "u1")).toBe("Anda");
    expect(actorLabel(make({}), "u2")).toBe("Rina Novita");
    expect(actorLabel(make({}), null)).toBe("Rina Novita");
  });
});
