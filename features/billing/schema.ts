import { apiEnvelope } from "@mono/auth";
import { z } from "zod";

/** Mirrors `project-tracker-api/src/features/billing/schema.ts`. */

export const PAYMENT_SCHEMES = [
  "dp_terms",
  "per_milestone",
  "lump_sum",
  "retainer",
  "custom",
] as const;
export const TERM_TRIGGERS = [
  "project_start",
  "project_completed",
  "milestone_approved",
  "date",
  "manual",
] as const;
export const TERM_STATUSES = ["scheduled", "invoiced", "paid", "cancelled"] as const;
export const INVOICE_STATUSES = ["draft", "issued", "partially_paid", "paid", "void"] as const;

export const PAYMENT_SOURCES = ["manual", "midtrans"] as const;
export const GATEWAY_MODES = ["sandbox", "production"] as const;

export type PaymentScheme = (typeof PAYMENT_SCHEMES)[number];
export type TermTrigger = (typeof TERM_TRIGGERS)[number];
export type TermStatus = (typeof TERM_STATUSES)[number];
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const SCHEME_LABEL: Record<PaymentScheme, string> = {
  dp_terms: "DP + termin",
  per_milestone: "Per milestone",
  lump_sum: "Lunas sekaligus",
  retainer: "Retainer bulanan",
  custom: "Kustom",
};
export const TRIGGER_LABEL: Record<TermTrigger, string> = {
  project_start: "Proyek mulai",
  project_completed: "Proyek selesai",
  milestone_approved: "Milestone disetujui",
  date: "Tanggal",
  manual: "Manual",
};
export const TERM_STATUS_LABEL: Record<TermStatus, string> = {
  scheduled: "Terjadwal",
  invoiced: "Ditagih",
  paid: "Lunas",
  cancelled: "Dibatalkan",
};
export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  draft: "Draft",
  issued: "Belum dibayar",
  partially_paid: "Dibayar sebagian",
  paid: "Lunas",
  void: "Dibatalkan",
};
export const INVOICE_STATUS_TONE: Record<
  InvoiceStatus,
  "default" | "success" | "danger" | "info" | "warning"
> = {
  draft: "default",
  issued: "info",
  partially_paid: "warning",
  paid: "success",
  void: "danger",
};

export const billingProfileSchema = z.object({
  issuer_name: z.string(),
  issuer_address: z.string(),
  issuer_npwp: z.string().nullable(),
  issuer_phone: z.string().nullable(),
  issuer_email: z.string().nullable(),
  bank_name: z.string(),
  bank_account: z.string(),
  bank_holder: z.string(),
  invoice_prefix: z.string(),
  default_due_days: z.number(),
  footer_note: z.string(),
});
export type BillingProfile = z.infer<typeof billingProfileSchema>;

export const paymentTermSchema = z.object({
  id: z.string(),
  position: z.number(),
  label: z.string(),
  amount: z.number(),
  percent: z.number().nullable(),
  trigger: z.enum(TERM_TRIGGERS),
  milestone_id: z.string().nullable(),
  due_on: z.string().nullable(),
  period: z.string().nullable(),
  status: z.enum(TERM_STATUSES),
  invoice_id: z.string().nullable(),
});
export type PaymentTerm = z.infer<typeof paymentTermSchema>;

export const invoiceSummarySchema = z.object({
  id: z.string(),
  number: z.string().nullable(),
  status: z.enum(INVOICE_STATUSES),
  term_id: z.string().nullable(),
  issue_date: z.string().nullable(),
  due_date: z.string().nullable(),
  total: z.number(),
  settled: z.number(),
});
export type InvoiceSummary = z.infer<typeof invoiceSummarySchema>;

export const projectBillingSchema = z.object({
  contract_value: z.number().nullable(),
  ppn_enabled: z.boolean(),
  pph23_enabled: z.boolean(),
  payment_scheme: z.enum(PAYMENT_SCHEMES).nullable(),
  billing: z.object({
    name: z.string().nullable(),
    address: z.string().nullable(),
    npwp: z.string().nullable(),
    email: z.string().nullable(),
  }),
  retainer: z.object({ amount: z.number().nullable(), day: z.number().nullable() }),
  terms: z.array(paymentTermSchema),
  invoices: z.array(invoiceSummarySchema),
  totals: z.object({
    contract: z.number(),
    billed: z.number(),
    received: z.number(),
    outstanding: z.number(),
  }),
  sum_matches: z.boolean(),
});
export type ProjectBilling = z.infer<typeof projectBillingSchema>;

export const invoiceDetailSchema = invoiceSummarySchema.extend({
  project_id: z.string(),
  subtotal: z.number(),
  dpp: z.number(),
  ppn: z.number(),
  ppn_enabled: z.boolean(),
  pph23_enabled: z.boolean(),
  /** 2% of the subtotal when enabled, else 0. */
  pph23_expected: z.number(),
  /** Outstanding less the PPh 23 the client has yet to withhold. */
  amount_due: z.number(),
  /** The client's online payment link; null when there is none. */
  pay_url: z.string().nullable(),
  notes: z.string(),
  items: z.array(
    z.object({
      id: z.string(),
      description: z.string(),
      qty: z.number(),
      unit_price: z.number(),
      amount: z.number(),
    })
  ),
  payments: z.array(
    z.object({
      id: z.string(),
      paid_on: z.string(),
      amount_received: z.number(),
      pph23_withheld: z.number(),
      reference: z.string().nullable(),
      recorded_by_name: z.string().nullable(),
      source: z.enum(PAYMENT_SOURCES),
      /** Soft-deleted: shown, but counted in no total. */
      deleted: z.boolean(),
      delete_reason: z.string().nullable(),
      pph23_slip_received: z.boolean(),
      pph23_slip_attachment_id: z.string().nullable(),
    })
  ),
  snapshot: z.unknown().nullable(),
});
export type InvoiceDetail = z.infer<typeof invoiceDetailSchema>;

export const letterheadLayoutSchema = z.object({
  logo: z.object({
    x: z.number(),
    y: z.number(),
    maxHeight: z.number(),
    maxWidth: z.number(),
  }),
  content: z.object({
    top: z.number(),
    bottom: z.number(),
    left: z.number(),
    right: z.number(),
  }),
  logoFirstPageOnly: z.boolean(),
});
export type LetterheadLayout = z.infer<typeof letterheadLayoutSchema>;
export const DEFAULT_LAYOUT: LetterheadLayout = {
  logo: { x: 12, y: 8, maxHeight: 17, maxWidth: 70 },
  content: { top: 42, bottom: 45, left: 20, right: 20 },
  logoFirstPageOnly: false,
};

export const letterheadSchema = z.object({
  id: z.string(),
  doc_type: z.string().nullable(),
  s3_key: z.string(),
  width: z.number(),
  height: z.number(),
  layout: letterheadLayoutSchema,
  url: z.string(),
});
export type Letterhead = z.infer<typeof letterheadSchema>;

/** The org's Midtrans account. The API never returns the Server or Signature Key. */
export const paymentGatewaySchema = z.object({
  connected: z.boolean(),
  /** This deployment has online payments configured. */
  enabled: z.boolean(),
  mode: z.enum(GATEWAY_MODES).nullable(),
  client_key: z.string().nullable(),
  connected_at: z.string().nullable(),
  webhook_url: z.string().nullable(),
});
export type PaymentGateway = z.infer<typeof paymentGatewaySchema>;

/** One payment whose client withheld PPh 23, and whether the bukti potong is in. */
export const slipListSchema = z.object({
  items: z.array(
    z.object({
      payment_id: z.string(),
      invoice_id: z.string(),
      invoice_number: z.string().nullable(),
      project_id: z.string(),
      project_name: z.string(),
      /** Its invoice cannot be opened then. */
      project_archived: z.boolean(),
      client_name: z.string(),
      pph23_withheld: z.number(),
      paid_on: z.string(),
      source: z.enum(PAYMENT_SOURCES),
      received: z.boolean(),
      attachment_id: z.string().nullable(),
    })
  ),
  total: z.number(),
  page: z.number(),
});
export type SlipList = z.infer<typeof slipListSchema>;
export type SlipRow = SlipList["items"][number];
export type SlipParams = {
  status: "missing" | "all";
  /** `YYYY-MM`, both inclusive. */
  from?: string;
  to?: string;
  page: number;
};

export const slipListResponseSchema = apiEnvelope(slipListSchema);
export const paymentGatewayResponseSchema = apiEnvelope(paymentGatewaySchema);
export const projectBillingResponseSchema = apiEnvelope(projectBillingSchema);
export const invoiceResponseSchema = apiEnvelope(invoiceDetailSchema);
export const profileResponseSchema = apiEnvelope(billingProfileSchema.nullable());
export const letterheadResponseSchema = apiEnvelope(letterheadSchema);
export const letterheadListResponseSchema = apiEnvelope(z.array(letterheadSchema));
export const emptyResponseSchema = apiEnvelope(z.null());

// ---- request bodies ----

export type ProjectBillingBody = {
  contract_value: number | null;
  ppn_enabled: boolean;
  pph23_enabled: boolean;
  billing_name: string | null;
  billing_address: string | null;
  billing_npwp: string | null;
  billing_email: string | null;
};
export type MiddleTrigger =
  | { trigger: "date"; due_on: string }
  | { trigger: "milestone_approved"; milestone_id: string };
export type PresetBody =
  | { scheme: "dp_terms"; percents: number[]; middle: MiddleTrigger[] }
  | { scheme: "per_milestone"; amounts: { milestone_id: string; amount: number }[] }
  | { scheme: "lump_sum"; at: "start" | "end" }
  | { scheme: "retainer"; amount: number; day: number };
export type TermBody = {
  label: string;
  amount: number;
  trigger: TermTrigger;
  milestone_id: string | null;
  due_on: string | null;
};
export type InvoiceUpdateBody = {
  items?: { description: string; qty: number; unit_price: number }[];
  notes?: string;
  issue_date?: string | null;
  due_date?: string | null;
};
export type PaymentBody = {
  paid_on: string;
  amount_received: number;
  pph23_withheld: number;
  reference: string;
};

export type PaymentGatewayBody = {
  server_key: string;
  signature_key: string;
  client_key: string;
};

const optionalText = (max: number) => z.string().trim().max(max, `Maksimal ${max} karakter`);

export const billingProfileFormSchema = z.object({
  issuer_name: z.string().trim().min(1, "Nama penerbit wajib diisi").max(150),
  issuer_address: z.string().trim().min(1, "Alamat wajib diisi").max(500),
  issuer_npwp: optionalText(30),
  issuer_phone: optionalText(30),
  issuer_email: z.union([z.literal(""), z.email("Email tidak valid")]),
  bank_name: z.string().trim().min(1, "Nama bank wajib diisi").max(100),
  bank_account: z.string().trim().min(1, "Nomor rekening wajib diisi").max(50),
  bank_holder: z.string().trim().min(1, "Nama pemilik rekening wajib diisi").max(150),
  invoice_prefix: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{1,20}$/, "Prefix hanya huruf, angka atau tanda minus"),
  default_due_days: z
    .string()
    .regex(/^\d{1,3}$/, "Isi jumlah hari 0–365")
    .refine((v) => Number(v) <= 365, "Isi jumlah hari 0–365"),
  footer_note: optionalText(500),
});
export type BillingProfileFormValues = z.infer<typeof billingProfileFormSchema>;

const gatewayKey = (label: string) =>
  z.string().trim().min(1, `${label} wajib diisi`).max(200, `${label} maksimal 200 karakter`);

export const paymentGatewayFormSchema = z.object({
  server_key: gatewayKey("Server Key"),
  signature_key: gatewayKey("Signature Key"),
  client_key: gatewayKey("Client Key"),
});
export type PaymentGatewayFormValues = z.infer<typeof paymentGatewayFormSchema>;
