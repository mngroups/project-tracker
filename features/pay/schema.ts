import { apiEnvelope } from "@mono/auth";
import { z } from "zod";

/** Mirrors the API's `features/payments/schema.ts`: one invoice, as its pay link shows it. */
export const payViewSchema = z.object({
  state: z.enum(["payable", "paid", "void", "unavailable"]),
  org_name: z.string(),
  logo_url: z.string().nullable(),
  invoice_number: z.string(),
  project_name: z.string(),
  issue_date: z.string(),
  due_date: z.string(),
  total: z.number(),
  /** Received plus withheld PPh 23. */
  settled: z.number(),
  /** `amount` is what is still to be withheld; `base` the subtotal it is 2% of. */
  pph23: z.object({ enabled: z.boolean(), amount: z.number(), base: z.number() }),
  amount_due: z.number(),
  bank: z.object({ name: z.string(), account: z.string(), holder: z.string() }).nullable(),
  sandbox: z.boolean(),
  popup: z.object({ client_key: z.string(), sandbox: z.boolean() }).nullable(),
  /** A transaction is open and not yet confirmed. */
  waiting: z.boolean(),
});
export type PayView = z.infer<typeof payViewSchema>;

/** `token` is Midtrans' Snap token, not the pay link's. */
export const checkoutSchema = z.object({
  token: z.string(),
  redirect_url: z.string(),
  client_key: z.string(),
  sandbox: z.boolean(),
});

export const payViewResponseSchema = apiEnvelope(payViewSchema);
export const checkoutResponseSchema = apiEnvelope(checkoutSchema);

/** This app's own route: the API's URL is server-only. */
export const payPdfUrl = (token: string) => `/bayar/${encodeURIComponent(token)}/pdf`;
