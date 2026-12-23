import { apiEnvelope } from "@mono/auth";
import type { StatusTone } from "@mono/ui";
import { z } from "zod";

import {
  answersSchema,
  formSpecSchema,
  type IntakeStatus,
  intakeStatusSchema,
} from "@/features/intake/schema";

export const INTAKE_TONE: Record<IntakeStatus, StatusTone> = {
  draft: "default",
  submitted: "info",
  approved: "success",
  rejected: "danger",
};

/** Tabs of the list, in display order. */
export const INTAKE_TABS = [
  "submitted",
  "draft",
  "approved",
  "rejected",
] as const satisfies readonly IntakeStatus[];

export const linkKindSchema = z.enum(["public", "invite", "website", "booking"]);
export type LinkKind = z.infer<typeof linkKindSchema>;
/** Kinds an organization has one live link of. */
export type OrgLinkKind = Exclude<LinkKind, "invite">;

export const intakeSummarySchema = z.object({
  id: z.string(),
  status: intakeStatusSchema,
  company_name: z.string(),
  contact_name: z.string(),
  contact_email: z.string(),
  project_title: z.string(),
  services: z.array(z.string()),
  link_kind: linkKindSchema,
  link_label: z.string(),
  files_count: z.number(),
  submitted_at: z.string().nullable(),
  created_at: z.string(),
  project_id: z.string().nullable(),
  /** Discovery slot the prospect booked (ISO with offset), when the form offered slots. */
  meeting_start: z.string().nullable(),
  meeting_end: z.string().nullable(),
  booking_status: z.enum(["booked", "failed"]).nullable(),
  /** The Calon client this intake belongs to, when it has one. */
  lead_id: z.string().nullable().optional(),
});
export type IntakeSummary = z.infer<typeof intakeSummarySchema>;

export const intakeCountsSchema = z.object({
  draft: z.number(),
  submitted: z.number(),
  approved: z.number(),
  rejected: z.number(),
});
export type IntakeCounts = z.infer<typeof intakeCountsSchema>;

export const intakeListResponseSchema = apiEnvelope(
  z.object({ items: z.array(intakeSummarySchema), counts: intakeCountsSchema })
);

export const intakeDetailSchema = intakeSummarySchema.extend({
  contact_phone: z.string(),
  form_version: z.string(),
  form: formSpecSchema,
  answers: answersSchema,
  /** Template id mapped from the first chosen service; the approve modal preselects it. */
  suggested_template_id: z.string().nullable(),
  reject_reason: z.string().nullable(),
  decided_by_name: z.string().nullable(),
  decided_at: z.string().nullable(),
  link_id: z.string(),
  files: z.array(
    z.object({
      id: z.string(),
      file_name: z.string(),
      content_type: z.string(),
      size: z.number(),
      created_at: z.string(),
    })
  ),
});
export type IntakeDetail = z.infer<typeof intakeDetailSchema>;
export const intakeDetailResponseSchema = apiEnvelope(intakeDetailSchema);

const linkStatusSchema = z.object({
  id: z.string().nullable(),
  active: z.boolean(),
  created_at: z.string().nullable(),
  /** The live link's token for copying it again; null when the API cannot show it. */
  token: z.string().nullable().default(null),
});

export const intakeLinksSchema = z.object({
  public: linkStatusSchema,
  website: linkStatusSchema,
  booking: linkStatusSchema.default({ id: null, active: false, created_at: null, token: null }),
  invites: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      created_at: z.string(),
      revoked_at: z.string().nullable(),
      intake_id: z.string().nullable(),
      intake_status: intakeStatusSchema.nullable(),
      company_name: z.string(),
      contact_name: z.string(),
      contact_email: z.string(),
    })
  ),
});
export type IntakeLinks = z.infer<typeof intakeLinksSchema>;
export const intakeLinksResponseSchema = apiEnvelope(intakeLinksSchema);

export const createdLinkSchema = z.object({
  id: z.string(),
  kind: linkKindSchema,
  token: z.string(),
  intake_id: z.string().nullable(),
});
export type CreatedLink = z.infer<typeof createdLinkSchema>;
export const createdLinkResponseSchema = apiEnvelope(createdLinkSchema);

export const inviteFormSchema = z.object({
  label: z.string().trim().min(1, "Label wajib diisi").max(150, "Maksimal 150 karakter"),
  company_name: z.string().trim().max(150, "Maksimal 150 karakter"),
  contact_name: z.string().trim().max(100, "Maksimal 100 karakter"),
  contact_email: z.union([z.literal(""), z.email("Email tidak valid")]),
});
export type InviteFormValues = z.infer<typeof inviteFormSchema>;

export const rejectFormSchema = z.object({
  reason: z.string().trim().min(1, "Alasan wajib diisi").max(1000, "Maksimal 1000 karakter"),
});
export type RejectFormValues = z.infer<typeof rejectFormSchema>;

const optionalDate = z.union([z.literal(""), z.iso.date()]);

export const approveFormSchema = z
  .object({
    name: z.string().trim().min(1, "Nama wajib diisi").max(150, "Maksimal 150 karakter"),
    template_id: z.string(),
    pm_name: z.string().trim().max(100, "Maksimal 100 karakter"),
    pm_email: z.union([z.literal(""), z.email("Email tidak valid")]),
    pm_phone: z
      .string()
      .trim()
      .regex(/^(\+?[0-9][0-9\s-]{7,19})?$/, "Nomor WhatsApp tidak valid"),
    start_date: optionalDate,
    target_date: optionalDate,
    create_client_account: z.boolean(),
  })
  .refine((v) => !v.start_date || !v.target_date || v.target_date >= v.start_date, {
    message: "Tanggal target harus setelah tanggal mulai",
    path: ["target_date"],
  });
export type ApproveFormValues = z.infer<typeof approveFormSchema>;

/** A client granted access to a project; the password exists only in this response. */
export const memberGrantSchema = z.object({
  user_id: z.string(),
  email: z.string(),
  name: z.string().optional(),
  created: z.boolean(),
  temporary_password: z.string().optional(),
});
export type MemberGrant = z.infer<typeof memberGrantSchema>;

export const approveResultSchema = z.object({
  project_id: z.string(),
  client: memberGrantSchema.nullable(),
  client_access: z.enum(["granted", "failed", "skipped"]),
  reason: z.string().optional(),
});
export type ApproveResult = z.infer<typeof approveResultSchema>;
export const approveResponseSchema = apiEnvelope(approveResultSchema);

export const emptyResponseSchema = apiEnvelope(z.null());
