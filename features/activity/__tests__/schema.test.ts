import { describe, expect, it } from "vitest";

import { activityListResponseSchema, noteFormSchema } from "../schema";

describe("noteFormSchema", () => {
  it("trims and requires a body", () => {
    expect(noteFormSchema.safeParse({ body: "  " }).error?.issues[0].message).toBe(
      "Catatan wajib diisi"
    );
    expect(noteFormSchema.parse({ body: " hi " }).body).toBe("hi");
  });
  it("caps at 1000 chars", () => {
    expect(noteFormSchema.safeParse({ body: "x".repeat(1001) }).error?.issues[0].message).toBe(
      "Maksimal 1000 karakter"
    );
  });
});

describe("activityListResponseSchema", () => {
  it.each([
    "milestone_completed",
    "milestone_reopened",
    "invoice_issued",
    "invoice_voided",
    "invoice_payment_recorded",
  ])("accepts type %s", (type) => {
    const res = activityListResponseSchema.safeParse({
      success: true,
      message: "ok",
      code: 200,
      data: {
        items: [
          {
            id: "a1",
            type,
            actor_id: "u1",
            actor_name: "Rina",
            actor_role: "Tim",
            created_at: "2026-12-14T02:00:00Z",
            is_new: false,
            milestone_id: "m1",
            payload: { title: "Desain" },
            count: 1,
            children: [],
          },
        ],
        total: 1,
        last_seen_at: null,
      },
    });
    expect(res.success).toBe(true);
  });
});
