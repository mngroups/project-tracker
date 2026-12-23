"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, FloatingTextarea, Form, FormDatePicker } from "@mono/ui";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { LEAD_STAGE_LABEL } from "../helpers/labels";
import { useAddLeadNote } from "../hooks/use-leads";
import type { LeadStage } from "../schema";

const schema = z.object({
  body: z.string().trim().min(1, "Wajib diisi").max(2000, "Maksimal 2000 karakter"),
  next_follow_up_on: z.string(),
});
type Values = z.infer<typeof schema>;
const EMPTY: Values = { body: "", next_follow_up_on: "" };

/** A note belongs to the lead's active stage (the API stamps it), so the label names it. */
export function AddNoteForm({ leadId, stage }: { leadId: string; stage: LeadStage }) {
  const add = useAddLeadNote(leadId);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const submit = form.handleSubmit((v) =>
    add.mutate(
      { body: v.body, next_follow_up_on: v.next_follow_up_on || null },
      { onSuccess: () => form.reset(EMPTY) }
    )
  );
  return (
    <Form {...form}>
      <form onSubmit={submit} className="space-y-3">
        <FloatingTextarea
          control={form.control}
          name="body"
          label={`Catatan untuk tahap ${LEAD_STAGE_LABEL[stage]}`}
          maxChars={2000}
          rows={3}
        />
        <FormDatePicker
          control={form.control}
          name="next_follow_up_on"
          label="Follow up berikutnya"
          testId="note-follow-up"
        />
        <Button
          type="submit"
          className="min-h-11 w-full md:w-auto"
          disabled={!form.formState.isValid || add.isPending}
        >
          Tambah catatan
        </Button>
      </form>
    </Form>
  );
}
