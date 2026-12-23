import { apiEnvelope } from "@mono/auth";
import type { StatusTone } from "@mono/ui";
import { z } from "zod";

export const LEAD_STAGES = [
  "new",
  "contacted",
  "discovery_scheduled",
  "discovery_done",
  "proposal",
  "won",
  "lost",
] as const;
export const LEAD_SOURCES = [
  "website",
  "instagram",
  "referral",
  "event",
  "whatsapp",
  "lainnya",
] as const;
export const LEAD_PLATFORMS = ["omza", "shopify"] as const;

export type LeadStage = (typeof LEAD_STAGES)[number];
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_STAGE_TONE: Record<LeadStage, StatusTone> = {
  new: "default",
  contacted: "info",
  discovery_scheduled: "info",
  discovery_done: "info",
  proposal: "warning",
  won: "success",
  lost: "danger",
};

export const leadSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  business_name: z.string(),
  whatsapp: z.string(),
  email: z.string(),
  source: z.enum(LEAD_SOURCES),
  platform: z.enum(LEAD_PLATFORMS).nullable(),
  stage: z.enum(LEAD_STAGES),
  owner_name: z.string().nullable(),
  next_follow_up_on: z.string().nullable(),
  due: z.boolean(),
  updated_at: z.string(),
});
export type LeadSummary = z.infer<typeof leadSummarySchema>;

export const leadListResponseSchema = apiEnvelope(z.object({ items: z.array(leadSummarySchema) }));

/** The detail page (Task 6) extends this; the create response only needs the id. */
export const leadCreatedResponseSchema = apiEnvelope(leadSummarySchema.passthrough());

export type LeadFilters = {
  stage?: LeadStage;
  owner?: "me";
  due?: "1";
  q?: string;
};

export const leadFormSchema = z.object({
  name: z.string().trim().min(1, "Wajib diisi").max(100, "Maksimal 100 karakter"),
  business_name: z.string().trim().max(150, "Maksimal 150 karakter"),
  whatsapp: z.string().trim().max(30, "Maksimal 30 karakter"),
  email: z.union([z.literal(""), z.string().trim().pipe(z.email("Email tidak valid"))]),
  source: z.enum(LEAD_SOURCES),
  services: z.array(z.string()),
  platform: z.enum(["none", ...LEAD_PLATFORMS]),
  next_follow_up_on: z.string(),
});
export type LeadFormValues = z.infer<typeof leadFormSchema>;
