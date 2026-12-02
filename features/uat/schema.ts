import { apiEnvelope } from "@mono/auth";
import { z } from "zod";

export const UAT_STATUSES = ["scheduled", "in_review", "passed", "failed", "cancelled"] as const;
export const UAT_RESULTS = ["untested", "passed", "failed"] as const;
export type UatResult = (typeof UAT_RESULTS)[number];

export const scenarioSchema = z.object({
  id: z.string(),
  task_id: z.string().nullable(),
  title: z.string(),
  steps: z.string(),
  position: z.number(),
  result: z.enum(UAT_RESULTS),
  client_note: z.string().nullable(),
  tested_by_name: z.string().nullable(),
  tested_at: z.string().nullable(),
  followup_task_id: z.string().nullable(),
});
export type Scenario = z.infer<typeof scenarioSchema>;

export const uatSessionSchema = z.object({
  id: z.string(),
  milestone_id: z.string(),
  round: z.number(),
  status: z.enum(UAT_STATUSES),
  starts_at: z.string(),
  ends_at: z.string(),
  duration_minutes: z.number(),
  meeting_url: z.string().nullable(),
  staging_url: z.string().nullable(),
  build_version: z.string().nullable(),
  review_until: z.string().nullable(),
  notes: z.string(),
  scenarios: z.array(scenarioSchema),
});
export type UatSession = z.infer<typeof uatSessionSchema>;

export const uatViewSchema = z.object({
  session: uatSessionSchema.nullable(),
  earlier_rounds: z.array(
    z.object({
      id: z.string(),
      round: z.number(),
      status: z.enum(UAT_STATUSES),
      starts_at: z.string(),
      scenario_count: z.number(),
      passed_count: z.number(),
      failed_count: z.number(),
    })
  ),
  effective_staging_url: z.string().nullable(),
  effective_build_version: z.string().nullable(),
});
export type UatView = z.infer<typeof uatViewSchema>;

export const uatViewResponseSchema = apiEnvelope(uatViewSchema);
export const uatSessionResponseSchema = apiEnvelope(uatSessionSchema);

export const isOpenSession = (s: Pick<UatSession, "status"> | null | undefined) =>
  s?.status === "scheduled" || s?.status === "in_review";

/** Local-time schedule + the editable scenario list (`id`/`task_id` survive an edit). */
export const uatFormSchema = z.object({
  date: z.string().min(1, "Tanggal wajib diisi"),
  time: z.string().min(1, "Jam wajib diisi"),
  duration_minutes: z.string().min(1),
  meeting_url: z.union([z.literal(""), z.url("Link tidak valid")]),
  staging_url: z.union([z.literal(""), z.url("Link tidak valid")]),
  build_version: z.string().trim().max(50, "Maksimal 50 karakter"),
  review_until: z.union([z.literal(""), z.iso.date()]),
  notes: z.string().trim().max(2000, "Maksimal 2000 karakter"),
  scenarios: z
    .array(
      z.object({
        id: z.string().optional(),
        task_id: z.string().nullable().optional(),
        title: z.string().trim().min(1, "Skenario wajib diisi").max(200, "Maksimal 200 karakter"),
      })
    )
    .max(100),
});
export type UatFormValues = z.infer<typeof uatFormSchema>;

/** What the server action takes: the form with the local date + time already made an instant. */
export type UatInput = {
  starts_at: string;
  duration_minutes: number;
  meeting_url: string;
  staging_url: string;
  build_version: string;
  review_until: string;
  notes: string;
  scenarios: { id?: string; task_id?: string | null; title: string }[];
};

export const icsResponseSchema = z.object({ filename: z.string(), content: z.string() });
export type IcsFile = z.infer<typeof icsResponseSchema>;
