import { apiEnvelope } from "@mono/auth";
import { z } from "zod";

export const emailPreferenceSchema = z.object({
  email: z.string(),
  weekly_summary: z.boolean(),
});
export const emailPreferenceResponseSchema = apiEnvelope(emailPreferenceSchema);
export type EmailPreference = z.infer<typeof emailPreferenceSchema>;

export const BAD_LINK_COPY = "Tautan tidak valid atau sudah kedaluwarsa";
export const UNSUBSCRIBED_COPY = "Anda tidak akan menerima update mingguan lagi";
export const RESUBSCRIBED_COPY = "Update mingguan diaktifkan kembali";
