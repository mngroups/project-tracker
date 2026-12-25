import { describe, expect, it } from "vitest";

import {
  billingSetupSchema,
  DEFAULT_SETUP,
  previewTerms,
  setupFromBilling,
  toSetupRequests,
} from "../setup";

const MS = [
  { id: "11111111-1111-4111-8111-111111111111", title: "Desain" },
  { id: "22222222-2222-4222-8222-222222222222", title: "Rilis" },
];
const dp = { ...DEFAULT_SETUP, contract_value: "50.000.000" };

describe("billing setup", () => {
  it("previews 30/40/30 of 50 jt as 15/20/15 jt with their triggers", () => {
    const withDate = {
      ...dp,
      middle: [{ trigger: "date" as const, due_on: "2027-02-01", milestone_id: "" }],
    };
    expect(previewTerms(withDate, MS)).toEqual([
      { label: "DP", amount: 15_000_000, percent: 30, trigger: "Proyek mulai" },
      { label: "Termin 2", amount: 20_000_000, percent: 40, trigger: "Tanggal 1 Feb 2027" },
      { label: "Pelunasan", amount: 15_000_000, percent: 30, trigger: "Proyek selesai" },
    ]);
  });

  it("rejects percents that do not add up to 100", () => {
    const r = billingSetupSchema.safeParse({
      ...dp,
      percents: [{ value: "30" }, { value: "39" }, { value: "30" }],
      middle: [{ trigger: "date", due_on: "2027-02-01", milestone_id: "" }],
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.message)).toContain("Total persentase harus 100%");
  });

  it("asks for the middle term's date or milestone", () => {
    const r = billingSetupSchema.safeParse(dp);
    expect(r.error?.issues.map((i) => i.message)).toContain("Pilih tanggal termin");
  });

  it("builds the settings and preset bodies", () => {
    const values = {
      ...dp,
      ppn_enabled: true,
      billing_name: " PT Klien ",
      middle: [
        { trigger: "milestone_approved" as const, due_on: "", milestone_id: MS[0]?.id ?? "" },
      ],
    };
    expect(toSetupRequests(values)).toEqual({
      settings: {
        contract_value: 50_000_000,
        ppn_enabled: true,
        pph23_enabled: false,
        billing_name: "PT Klien",
        billing_address: null,
        billing_npwp: null,
        billing_email: null,
      },
      preset: {
        scheme: "dp_terms",
        percents: [30, 40, 30],
        middle: [{ trigger: "milestone_approved", milestone_id: MS[0]?.id }],
      },
    });
  });

  it("builds lump-sum, retainer and per-milestone presets", () => {
    expect(toSetupRequests({ ...dp, scheme: "lump_sum", lump_at: "start" }).preset).toEqual({
      scheme: "lump_sum",
      at: "start",
    });
    expect(
      toSetupRequests({
        ...dp,
        contract_value: "",
        scheme: "retainer",
        retainer_amount: "5.000.000",
        retainer_day: "25",
      })
    ).toMatchObject({
      settings: { contract_value: null },
      preset: { scheme: "retainer", amount: 5_000_000, day: 25 },
    });
    const amounts = [
      { milestone_id: MS[0]?.id ?? "", amount: "20.000.000" },
      { milestone_id: MS[1]?.id ?? "", amount: "30.000.000" },
    ];
    expect(toSetupRequests({ ...dp, scheme: "per_milestone", amounts }).preset).toEqual({
      scheme: "per_milestone",
      amounts: [
        { milestone_id: MS[0]?.id, amount: 20_000_000 },
        { milestone_id: MS[1]?.id, amount: 30_000_000 },
      ],
    });
  });

  it("requires per-milestone amounts to match the contract", () => {
    const r = billingSetupSchema.safeParse({
      ...dp,
      scheme: "per_milestone",
      amounts: [{ milestone_id: MS[0]?.id, amount: "10.000.000" }],
    });
    expect(r.error?.issues.map((i) => i.message)).toContain(
      "Total termin harus sama dengan nilai kontrak"
    );
  });

  it("requires a contract value except for a retainer", () => {
    const r = billingSetupSchema.safeParse({ ...DEFAULT_SETUP, scheme: "lump_sum" });
    expect(r.error?.issues.map((i) => i.message)).toContain("Nilai kontrak wajib diisi");
    const retainer = billingSetupSchema.safeParse({
      ...DEFAULT_SETUP,
      scheme: "retainer",
      retainer_amount: "5000000",
      retainer_day: "1",
    });
    expect(retainer.success).toBe(true);
  });

  it("prefills from saved billing, reading percents back from the terms", () => {
    const values = setupFromBilling(
      {
        contract_value: 50_000_000,
        ppn_enabled: true,
        payment_scheme: "dp_terms",
        billing: { name: "PT A", address: null, npwp: null, email: "a@b.co" },
        retainer: { amount: null, day: null },
        terms: [
          { percent: 50, trigger: "project_start", milestone_id: null, due_on: null },
          { percent: 50, trigger: "project_completed", milestone_id: null, due_on: null },
        ],
      } as never,
      MS
    );
    expect(values).toMatchObject({
      contract_value: "50.000.000",
      ppn_enabled: true,
      billing_name: "PT A",
      billing_email: "a@b.co",
      scheme: "dp_terms",
      percents: [{ value: "50" }, { value: "50" }],
      middle: [],
    });
    expect(values.amounts.map((a) => a.milestone_id)).toEqual(MS.map((m) => m.id));
  });

  describe("after part of the contract is billed", () => {
    // Billed terms stay; a new scheme splits only the rest (the API does the same).
    it("previews the new scheme on what is left", () => {
      const v = { ...dp, billed: 15_000_000, scheme: "lump_sum" as const, lump_at: "end" as const };
      expect(previewTerms(v, MS)).toEqual([
        { label: "Pembayaran penuh", amount: 35_000_000, percent: 100, trigger: "Proyek selesai" },
      ]);
    });

    it("matches per-milestone amounts against what is left", () => {
      const base = { ...dp, billed: 10_000_000, scheme: "per_milestone" as const };
      const ok = billingSetupSchema.safeParse({
        ...base,
        amounts: [{ milestone_id: MS[1]?.id, amount: "40.000.000" }],
      });
      expect(ok.success).toBe(true);
      const off = billingSetupSchema.safeParse({
        ...base,
        amounts: [{ milestone_id: MS[1]?.id, amount: "50.000.000" }],
      });
      expect(off.error?.issues.map((i) => i.message)).toContain(
        "Total termin harus sama dengan sisa yang belum ditagih"
      );
    });

    it("prefills from the unbilled terms and leaves billed milestones out", () => {
      const values = setupFromBilling(
        {
          contract_value: 50_000_000,
          ppn_enabled: false,
          payment_scheme: "dp_terms",
          billing: { name: null, address: null, npwp: null, email: null },
          retainer: { amount: null, day: null },
          terms: [
            {
              status: "paid",
              amount: 10_000_000,
              percent: 20,
              trigger: "milestone_approved",
              milestone_id: MS[0]?.id,
              due_on: null,
            },
            {
              status: "scheduled",
              amount: 20_000_000,
              percent: 40,
              trigger: "date",
              milestone_id: null,
              due_on: "2027-01-01",
            },
            {
              status: "scheduled",
              amount: 20_000_000,
              percent: 40,
              trigger: "project_completed",
              milestone_id: null,
              due_on: null,
            },
          ],
        } as never,
        MS
      );
      expect(values.billed).toBe(10_000_000);
      expect(values.percents).toEqual([{ value: "50" }, { value: "50" }]);
      expect(values.amounts.map((a) => a.milestone_id)).toEqual([MS[1]?.id]);
    });
  });
});
