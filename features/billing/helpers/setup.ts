import { z } from "zod";

import { formatProjectDate } from "@/features/projects/helpers/format-date";

import type { PresetBody, ProjectBilling, ProjectBillingBody } from "../schema";
import { TRIGGER_LABEL } from "../schema";
import { rupiahDigits } from "./forms";
import { parseRupiahInput, splitByPercent } from "./money";

/** Schemes a person picks; `custom` is what a scheme becomes once its terms are edited. */
export const SETUP_SCHEMES = ["dp_terms", "per_milestone", "lump_sum", "retainer"] as const;
export type SetupScheme = (typeof SETUP_SCHEMES)[number];

export const SETUP_MESSAGES = {
  percentSum: "Total persentase harus 100%",
  amountSum: "Total termin harus sama dengan nilai kontrak",
  amountRest: "Total termin harus sama dengan sisa yang belum ditagih",
  contract: "Nilai kontrak wajib diisi",
  date: "Pilih tanggal termin",
  milestone: "Pilih milestone",
} as const;

const middleRow = z.object({
  trigger: z.enum(["date", "milestone_approved"]),
  due_on: z.string(),
  milestone_id: z.string(),
});

export const billingSetupSchema = z
  .object({
    contract_value: z.string(),
    ppn_enabled: z.boolean(),
    pph23_enabled: z.boolean(),
    billing_name: z.string().trim().max(150, "Maksimal 150 karakter"),
    billing_address: z.string().trim().max(500, "Maksimal 500 karakter"),
    billing_npwp: z.string().trim().max(30, "Maksimal 30 karakter"),
    billing_email: z.union([z.literal(""), z.email("Email tidak valid")]),
    scheme: z.enum(SETUP_SCHEMES),
    percents: z.array(z.object({ value: z.string() })),
    middle: z.array(middleRow),
    amounts: z.array(z.object({ milestone_id: z.string(), amount: z.string() })),
    lump_at: z.enum(["start", "end"]),
    retainer_amount: z.string(),
    retainer_day: z.string(),
    /** Already invoiced or paid; a new scheme splits only the rest, as the API does. */
    billed: z.number(),
  })
  .superRefine((v, ctx) => {
    const contract = parseRupiahInput(v.contract_value);
    if (v.scheme !== "retainer" && !contract) {
      ctx.addIssue({ code: "custom", path: ["contract_value"], message: SETUP_MESSAGES.contract });
    }
    if (v.scheme === "dp_terms") {
      const percents = v.percents.map((p) => Number(p.value));
      const valid = percents.every((p) => Number.isInteger(p) && p >= 1 && p <= 100);
      if (!valid || percents.reduce((a, b) => a + b, 0) !== 100) {
        ctx.addIssue({ code: "custom", path: ["percents"], message: SETUP_MESSAGES.percentSum });
      }
      // On the list, not the field: a just-added row must not open in red.
      const gap = middleGap(v.middle);
      if (gap) ctx.addIssue({ code: "custom", path: ["middle"], message: gap });
    }
    if (v.scheme === "per_milestone") {
      const sum = v.amounts.reduce((s, a) => s + (parseRupiahInput(a.amount) ?? 0), 0);
      if (v.amounts.length === 0 || sum !== (contract ?? 0) - v.billed) {
        const message = v.billed > 0 ? SETUP_MESSAGES.amountRest : SETUP_MESSAGES.amountSum;
        ctx.addIssue({ code: "custom", path: ["amounts"], message });
      }
    }
    if (v.scheme === "retainer") {
      if (!parseRupiahInput(v.retainer_amount)) {
        ctx.addIssue({
          code: "custom",
          path: ["retainer_amount"],
          message: "Nominal retainer wajib diisi",
        });
      }
      const day = Number(v.retainer_day);
      if (!(Number.isInteger(day) && day >= 1 && day <= 28)) {
        ctx.addIssue({ code: "custom", path: ["retainer_day"], message: "Pilih tanggal 1–28" });
      }
    }
  });
export type BillingSetupValues = z.infer<typeof billingSetupSchema>;

export const DEFAULT_SETUP: BillingSetupValues = {
  contract_value: "",
  ppn_enabled: false,
  pph23_enabled: false,
  billing_name: "",
  billing_address: "",
  billing_npwp: "",
  billing_email: "",
  scheme: "dp_terms",
  percents: [{ value: "30" }, { value: "40" }, { value: "30" }],
  middle: [{ trigger: "date", due_on: "", milestone_id: "" }],
  amounts: [],
  lump_at: "end",
  retainer_amount: "",
  retainer_day: "1",
  billed: 0,
};

/** What a middle term still needs, or null when it is complete. */
export function middleGap(middle: BillingSetupValues["middle"]): string | null {
  for (const m of middle) {
    if (m.trigger === "date" && !m.due_on) return SETUP_MESSAGES.date;
    if (m.trigger === "milestone_approved" && !m.milestone_id) return SETUP_MESSAGES.milestone;
  }
  return null;
}

/** Middle rows follow the percent rows: one per term between DP and Pelunasan. */
export function resizeMiddle(
  middle: BillingSetupValues["middle"],
  percentCount: number
): BillingSetupValues["middle"] {
  const want = Math.max(0, percentCount - 2);
  const next = middle.slice(0, want);
  while (next.length < want) next.push({ trigger: "date", due_on: "", milestone_id: "" });
  return next;
}

export type PreviewTerm = {
  label: string;
  amount: number;
  percent: number | null;
  trigger: string;
};
type Milestone = { id: string; title: string };

/** The terms the API will create for these values: same labels, same rounding. */
export function previewTerms(
  v: BillingSetupValues,
  milestones: readonly Milestone[]
): PreviewTerm[] {
  const contract = (parseRupiahInput(v.contract_value) ?? 0) - v.billed;
  switch (v.scheme) {
    case "dp_terms": {
      const percents = v.percents.map((p) => Number(p.value) || 0);
      const amounts = splitByPercent(contract, percents);
      const last = percents.length - 1;
      return percents.map((percent, i) => {
        const amount = amounts[i] ?? 0;
        if (i === 0) return { label: "DP", amount, percent, trigger: TRIGGER_LABEL.project_start };
        if (i === last) {
          return { label: "Pelunasan", amount, percent, trigger: TRIGGER_LABEL.project_completed };
        }
        const m = v.middle[i - 1];
        const trigger =
          m?.trigger === "milestone_approved"
            ? `Milestone "${milestones.find((x) => x.id === m.milestone_id)?.title ?? "-"}"`
            : `Tanggal ${formatProjectDate(m?.due_on || null)}`;
        return { label: `Termin ${i + 1}`, amount, percent, trigger };
      });
    }
    case "per_milestone":
      return v.amounts.map((a) => ({
        label: milestones.find((m) => m.id === a.milestone_id)?.title ?? "-",
        amount: parseRupiahInput(a.amount) ?? 0,
        percent: null,
        trigger: TRIGGER_LABEL.milestone_approved,
      }));
    case "lump_sum":
      return [
        {
          label: "Pembayaran penuh",
          amount: contract,
          percent: 100,
          trigger:
            v.lump_at === "start" ? TRIGGER_LABEL.project_start : TRIGGER_LABEL.project_completed,
        },
      ];
    case "retainer":
      return [];
  }
}

const orNull = (s: string) => s.trim() || null;

export function toSetupRequests(v: BillingSetupValues): {
  settings: ProjectBillingBody;
  preset: PresetBody;
} {
  const settings: ProjectBillingBody = {
    contract_value: parseRupiahInput(v.contract_value),
    ppn_enabled: v.ppn_enabled,
    pph23_enabled: v.pph23_enabled,
    billing_name: orNull(v.billing_name),
    billing_address: orNull(v.billing_address),
    billing_npwp: orNull(v.billing_npwp),
    billing_email: orNull(v.billing_email),
  };
  let preset: PresetBody;
  switch (v.scheme) {
    case "dp_terms":
      preset = {
        scheme: "dp_terms",
        percents: v.percents.map((p) => Number(p.value)),
        middle: v.middle.map((m) =>
          m.trigger === "date"
            ? { trigger: "date", due_on: m.due_on }
            : { trigger: "milestone_approved", milestone_id: m.milestone_id }
        ),
      };
      break;
    case "per_milestone":
      preset = {
        scheme: "per_milestone",
        amounts: v.amounts.map((a) => ({
          milestone_id: a.milestone_id,
          amount: parseRupiahInput(a.amount) ?? 0,
        })),
      };
      break;
    case "lump_sum":
      preset = { scheme: "lump_sum", at: v.lump_at };
      break;
    case "retainer":
      preset = {
        scheme: "retainer",
        amount: parseRupiahInput(v.retainer_amount) ?? 0,
        day: Number(v.retainer_day),
      };
      break;
  }
  return { settings, preset };
}

/** Form values from saved billing, so "Ubah skema" starts where the project is. */
export function setupFromBilling(
  b: ProjectBilling,
  milestones: readonly Milestone[]
): BillingSetupValues {
  const scheme: SetupScheme =
    b.payment_scheme && b.payment_scheme !== "custom" ? b.payment_scheme : "dp_terms";
  const isBilled = (t: { status: string }) => t.status === "invoiced" || t.status === "paid";
  const billed = b.terms.filter(isBilled).reduce((sum, t) => sum + t.amount, 0);
  // Only the unbilled terms can change; their percents are of what is left.
  const open = b.terms.filter((t) => !isBilled(t) && t.status !== "cancelled");
  const left = (b.contract_value ?? 0) - billed;
  const percents =
    billed === 0
      ? open.map((t) => t.percent)
      : open.map((t) => (left > 0 ? Math.round((t.amount * 100) / left) : null));
  const dpFromTerms =
    scheme === "dp_terms" &&
    percents.length >= 2 &&
    percents.every((p) => p !== null && p >= 1) &&
    percents.reduce<number>((sum, p) => sum + (p ?? 0), 0) === 100;
  const middleTerms = dpFromTerms ? open.slice(1, -1) : [];
  const amountOf = (id: string) => open.find((t) => t.milestone_id === id)?.amount;
  const billedMilestones = new Set(b.terms.filter(isBilled).map((t) => t.milestone_id));
  const first = open[0];
  return {
    ...DEFAULT_SETUP,
    contract_value: b.contract_value === null ? "" : rupiahDigits(b.contract_value),
    ppn_enabled: b.ppn_enabled,
    pph23_enabled: b.pph23_enabled,
    billing_name: b.billing.name ?? "",
    billing_address: b.billing.address ?? "",
    billing_npwp: b.billing.npwp ?? "",
    billing_email: b.billing.email ?? "",
    scheme,
    ...(dpFromTerms && {
      percents: percents.map((p) => ({ value: String(p) })),
      middle: middleTerms.map((t) =>
        t.trigger === "milestone_approved"
          ? {
              trigger: "milestone_approved" as const,
              due_on: "",
              milestone_id: t.milestone_id ?? "",
            }
          : { trigger: "date" as const, due_on: t.due_on ?? "", milestone_id: "" }
      ),
    }),
    billed,
    amounts: milestones
      .filter((m) => !billedMilestones.has(m.id))
      .map((m) => {
        const amount = amountOf(m.id);
        return { milestone_id: m.id, amount: amount === undefined ? "" : rupiahDigits(amount) };
      }),
    lump_at: scheme === "lump_sum" && first?.trigger === "project_start" ? "start" : "end",
    retainer_amount: b.retainer.amount === null ? "" : rupiahDigits(b.retainer.amount),
    retainer_day: String(b.retainer.day ?? 1),
  };
}
