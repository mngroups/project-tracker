import { apiEnvelope } from "@mono/auth";
import { z } from "zod";

import { noteItemSchema, weeklyUpdateSchema } from "@/features/activity/schema";
import { projectHealthSchema, projectStatusSchema } from "@/features/projects/schema";

export const homeSchema = z.object({
  awaiting: z.array(
    z.object({
      project_id: z.string(),
      project_name: z.string(),
      milestone_id: z.string(),
      milestone_title: z.string(),
      due_date: z.string().nullable(),
      submitted_at: z.string(),
      submitted_by_name: z.string(),
      /** The open UAT session of this milestone; absent on older API builds. */
      uat: z
        .object({
          starts_at: z.string(),
          meeting_url: z.string().nullable(),
          staging_url: z.string().nullable(),
          round: z.number(),
        })
        .nullable()
        .optional(),
    })
  ),
  projects: z.array(
    z.object({
      id: z.string(),
      code: z.string(),
      name: z.string(),
      status: projectStatusSchema,
      health: projectHealthSchema,
      pm_name: z.string().nullable(),
      progress: z.number(),
      progress_delta: z.number().nullable(),
      unseen_count: z.number(),
      next_milestone: z.object({ title: z.string(), due_date: z.string().nullable() }).nullable(),
      latest_note: noteItemSchema.nullable(),
      latest_update: weeklyUpdateSchema.nullable(),
    })
  ),
  insights: z.object({
    tasks_done_week: z.number(),
    files_added_week: z.number(),
    on_target: z.number(),
    forecastable: z.number(),
    late: z.number(),
    active: z.number(),
  }),
});
export type Home = z.infer<typeof homeSchema>;

export const homeResponseSchema = apiEnvelope(homeSchema);
