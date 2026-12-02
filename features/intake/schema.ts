import { apiEnvelope } from "@mono/auth";
import { z } from "zod";

export const BUDGET_KEYS = ["lt_50jt", "50_150jt", "150_500jt", "gt_500jt", "belum_tahu"] as const;
export const budgetKeySchema = z.enum(BUDGET_KEYS);
export type BudgetKey = z.infer<typeof budgetKeySchema>;

export const BUDGET_LABEL: Record<BudgetKey, string> = {
  lt_50jt: "< Rp50 juta",
  "50_150jt": "Rp50–150 juta",
  "150_500jt": "Rp150–500 juta",
  gt_500jt: "> Rp500 juta",
  belum_tahu: "Belum tahu",
};

export const BUDGET_OPTIONS = BUDGET_KEYS.map((value) => ({ value, label: BUDGET_LABEL[value] }));

/** `project_type` value for "none of the templates". */
export const OTHER_TYPE = "lainnya";

export const INTAKE_STATUSES = ["draft", "submitted", "approved", "rejected"] as const;
export const intakeStatusSchema = z.enum(INTAKE_STATUSES);
export type IntakeStatus = z.infer<typeof intakeStatusSchema>;

export const INTAKE_STATUS_LABEL: Record<IntakeStatus, string> = {
  draft: "Draf",
  submitted: "Diajukan",
  approved: "Disetujui",
  rejected: "Ditolak",
};

/** The form fields as the API stores them (strings are "" when unset). */
export const intakeFieldsSchema = z.object({
  company_name: z.string(),
  contact_name: z.string(),
  contact_email: z.string(),
  contact_phone: z.string(),
  contact_title: z.string(),
  project_title: z.string(),
  project_type: z.string(),
  goals: z.string(),
  scope: z.string(),
  target_users: z.string(),
  references: z.string(),
  target_date: z.string().nullable(),
  budget_range: budgetKeySchema.nullable(),
});
export type IntakeFields = z.infer<typeof intakeFieldsSchema>;

export const intakeFileSchema = z.object({
  id: z.string(),
  file_name: z.string(),
  content_type: z.string(),
  size: z.number(),
});
export type IntakeFile = z.infer<typeof intakeFileSchema>;

export const intakeLinkViewSchema = z.object({
  kind: z.enum(["public", "invite"]),
  label: z.string(),
  templates: z.array(z.object({ id: z.string(), name: z.string() })),
  intake: intakeFieldsSchema.nullable(),
  status: intakeStatusSchema.nullable(),
  files: z.array(intakeFileSchema),
});
export type IntakeLinkView = z.infer<typeof intakeLinkViewSchema>;
export const intakeLinkViewResponseSchema = apiEnvelope(intakeLinkViewSchema);

export const submitResponseSchema = apiEnvelope(z.object({ id: z.string(), status: z.string() }));
export const commitFileResponseSchema = apiEnvelope(intakeFileSchema);

export const MAX_INTAKE_FILES = 5;

const optionalDate = z.union([z.literal(""), z.iso.date("Tanggal tidak valid")]);

export const intakeFormSchema = z.object({
  company_name: z
    .string()
    .trim()
    .min(1, "Nama perusahaan wajib diisi")
    .max(150, "Maksimal 150 karakter"),
  contact_name: z
    .string()
    .trim()
    .min(1, "Nama kontak wajib diisi")
    .max(100, "Maksimal 100 karakter"),
  contact_email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi")
    .max(254)
    .pipe(z.email("Email tidak valid")),
  contact_phone: z
    .string()
    .trim()
    .min(1, "Nomor WhatsApp wajib diisi")
    .max(30, "Maksimal 30 karakter")
    .regex(/^\+?[0-9][0-9\s-]{7,29}$/, "Nomor WhatsApp tidak valid"),
  contact_title: z.string().trim().max(100, "Maksimal 100 karakter"),
  project_title: z
    .string()
    .trim()
    .min(1, "Judul project wajib diisi")
    .max(150, "Maksimal 150 karakter"),
  project_type: z.string().min(1, "Pilih jenis project"),
  goals: z.string().trim().min(1, "Tujuan wajib diisi").max(4000, "Maksimal 4000 karakter"),
  scope: z.string().trim().min(1, "Ruang lingkup wajib diisi").max(4000, "Maksimal 4000 karakter"),
  target_users: z.string().trim().max(2000, "Maksimal 2000 karakter"),
  target_date: optionalDate,
  budget_range: z.union([z.literal(""), budgetKeySchema]),
  references: z.string().trim().max(2000, "Maksimal 2000 karakter"),
  /** Honeypot: real people never see it. */
  website: z.string(),
});
export type IntakeFormValues = z.infer<typeof intakeFormSchema>;

export type IntakeDraftBody = Omit<IntakeFormValues, "website">;

export const EMPTY_INTAKE_FORM: IntakeFormValues = {
  company_name: "",
  contact_name: "",
  contact_email: "",
  contact_phone: "",
  contact_title: "",
  project_title: "",
  project_type: "",
  goals: "",
  scope: "",
  target_users: "",
  target_date: "",
  budget_range: "",
  references: "",
  website: "",
};

export const toFormValues = (fields: IntakeFields | null): IntakeFormValues =>
  fields
    ? {
        ...fields,
        target_date: fields.target_date ?? "",
        budget_range: fields.budget_range ?? "",
        website: "",
      }
    : EMPTY_INTAKE_FORM;

/** Steps and the fields each one validates before "Lanjut". */
export const INTAKE_STEPS = [
  {
    key: "kontak",
    title: "Perusahaan & kontak",
    fields: ["company_name", "contact_name", "contact_email", "contact_phone", "contact_title"],
  },
  {
    key: "project",
    title: "Tentang project",
    fields: ["project_title", "project_type", "goals", "scope", "target_users"],
  },
  {
    key: "waktu",
    title: "Waktu & anggaran",
    fields: ["target_date", "budget_range", "references"],
  },
  { key: "lampiran", title: "Lampiran", fields: [] },
] as const satisfies readonly {
  key: string;
  title: string;
  fields: readonly (keyof IntakeFormValues)[];
}[];

export const FILE_ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx,.pptx,.zip,.txt,.csv";
export const FILE_MAX_MB = 25;
