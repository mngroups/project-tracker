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
  "threads",
  "tiktok",
  "komunitas",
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

export const LEAD_ACTIVITY_KINDS = ["note", "stage_change", "system"] as const;

export const leadActivitySchema = z.object({
  id: z.string(),
  kind: z.enum(LEAD_ACTIVITY_KINDS),
  body: z.string(),
  created_by: z.string(),
  created_by_name: z.string(),
  created_at: z.string(),
  /** The lead's stage when it was written; null for older entries. */
  stage: z.enum(LEAD_STAGES).nullable(),
});
export type LeadActivity = z.infer<typeof leadActivitySchema>;

export const leadIntakeSchema = z.object({
  id: z.string(),
  status: z.string(),
  form_version: z.string(),
  submitted_at: z.string().nullable(),
  meeting_start: z.string().nullable(),
  booking_status: z.string().nullable(),
});
export type LeadIntake = z.infer<typeof leadIntakeSchema>;

export const leadDetailSchema = leadSummarySchema.extend({
  services: z.array(z.string()),
  lost_reason: z.string().nullable(),
  owner_id: z.string().nullable(),
  project_id: z.string().nullable(),
  project_code: z.string().nullable(),
  /** General note for the lead, separate from the per-stage history. */
  notes: z.string(),
  created_at: z.string(),
  activities: z.array(leadActivitySchema),
  intakes: z.array(leadIntakeSchema),
});
export type LeadDetail = z.infer<typeof leadDetailSchema>;

export const leadDetailResponseSchema = apiEnvelope(leadDetailSchema);
export const leadCreatedResponseSchema = leadDetailResponseSchema;
export const leadInviteResponseSchema = apiEnvelope(
  z.object({ url: z.string(), token: z.string() })
);

export type LeadPatchBody = {
  name?: string;
  business_name?: string;
  whatsapp?: string;
  email?: string;
  source?: string;
  services?: string[];
  platform?: string | null;
  stage?: LeadStage;
  lost_reason?: string | null;
  next_follow_up_on?: string | null;
  notes?: string;
};
export type LeadNoteBody = { body: string; next_follow_up_on?: string | null };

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
