import { apiEnvelope } from "@mono/auth";
import { z } from "zod";

export const INTAKE_STATUSES = ["draft", "submitted", "approved", "rejected"] as const;
export const intakeStatusSchema = z.enum(INTAKE_STATUSES);
export type IntakeStatus = z.infer<typeof intakeStatusSchema>;

export const INTAKE_STATUS_LABEL: Record<IntakeStatus, string> = {
  draft: "Draf",
  submitted: "Diajukan",
  approved: "Disetujui",
  rejected: "Ditolak",
};

export const intakeFileSchema = z.object({
  id: z.string(),
  file_name: z.string(),
  content_type: z.string(),
  size: z.number(),
});
export type IntakeFile = z.infer<typeof intakeFileSchema>;

export const OTHER_VALUE = "lainnya";
export const MAX_INTAKE_FILES = 5;
export const FILE_ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx,.pptx,.zip,.txt,.csv";
export const FILE_MAX_MB = 25;

export const QUESTION_TYPES = [
  "text",
  "email",
  "tel",
  "textarea",
  "single",
  "multi",
  "checklist_assets",
  "date_or_flexible",
  "priority_per_choice",
  "slot",
] as const;

export const questionSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.enum(QUESTION_TYPES),
  required: z.boolean(),
  help: z.string().optional(),
  placeholder: z.string().optional(),
  options: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
  allow_other: z.boolean().optional(),
  show_if: z.object({ question: z.string(), values: z.array(z.string()) }).optional(),
  max_length: z.number().optional(),
  priority_of: z.string().optional(),
  /** Required only while the answer to this question is empty (day/time prefs when no slot is picked). */
  required_unless: z.string().optional(),
});
export type Question = z.infer<typeof questionSchema>;

export const formStepSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  questions: z.array(questionSchema),
});
export type FormStep = z.infer<typeof formStepSchema>;

export const formSpecSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  estimated_minutes: z.number(),
  steps: z.array(formStepSchema),
});
export type FormSpec = z.infer<typeof formSpecSchema>;

export const SLOT_ID = "meeting_slot";

export const slotsSchema = z.object({
  available: z.boolean(),
  slot_minutes: z.number(),
  slots: z.array(z.string()),
});
export type Slots = z.infer<typeof slotsSchema>;
export const slotsResponseSchema = apiEnvelope(slotsSchema);

/** Answers are keyed by question id; the shape per type is described by the spec. */
export const answersSchema = z.record(z.string(), z.unknown());
export type Answers = Record<string, unknown>;

export const intakeLinkViewSchema = z.object({
  kind: z.enum(["public", "invite", "booking"]),
  label: z.string(),
  form: formSpecSchema,
  form_version: z.string(),
  answers: answersSchema,
  status: intakeStatusSchema.nullable(),
  files: z.array(intakeFileSchema),
});
export type IntakeLinkView = z.infer<typeof intakeLinkViewSchema>;
export const intakeLinkViewResponseSchema = apiEnvelope(intakeLinkViewSchema);

export const submitResponseSchema = apiEnvelope(z.object({ id: z.string(), status: z.string() }));
export const commitFileResponseSchema = apiEnvelope(intakeFileSchema);
