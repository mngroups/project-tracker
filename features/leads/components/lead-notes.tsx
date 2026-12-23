"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  FloatingTextarea,
  Form,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@mono/ui";
import { cn } from "@mono/utils";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { CAPTION } from "@/components/section-title";

import { LEAD_STAGE_LABEL } from "../helpers/labels";
import { useUpdateLead } from "../hooks/use-leads";
import { LEAD_STAGES, type LeadDetail, type LeadStage } from "../schema";
import { AddNoteForm } from "./add-note-form";
import { LeadActivityLog } from "./lead-activity-log";

const CARD = "min-w-0 rounded-2xl border bg-card p-5 md:p-6";
const ALL = "all";

const generalSchema = z.object({ notes: z.string().max(5000, "Maksimal 5000 karakter") });
type GeneralValues = z.infer<typeof generalSchema>;

/** One free-text note for the whole lead, apart from the per-stage history. */
export function GeneralNoteCard({ lead }: { lead: LeadDetail }) {
  const update = useUpdateLead(lead.id);
  const form = useForm<GeneralValues>({
    resolver: zodResolver(generalSchema),
    mode: "onChange",
    defaultValues: { notes: lead.notes },
  });
  const submit = form.handleSubmit((v) =>
    update.mutate({ notes: v.notes.trim() }, { onSuccess: (d) => form.reset({ notes: d.notes }) })
  );
  return (
    <section className={cn(CARD, "space-y-4")}>
      <h2 className={CAPTION}>Catatan umum</h2>
      <Form {...form}>
        <form onSubmit={submit} className="space-y-3">
          <FloatingTextarea
            control={form.control}
            name="notes"
            label="Catatan umum"
            maxChars={5000}
            rows={4}
          />
          <Button
            type="submit"
            className="min-h-11 w-full md:w-auto"
            disabled={!form.formState.isDirty || !form.formState.isValid || update.isPending}
          >
            Simpan catatan
          </Button>
        </form>
      </Form>
    </section>
  );
}

/** Notes and history, filtered by stage. The filter starts on, and follows, the active stage. */
export function LeadNotesCard({ lead }: { lead: LeadDetail }) {
  const [filter, setFilter] = useState<LeadStage | typeof ALL>(lead.stage);
  useEffect(() => setFilter(lead.stage), [lead.stage]);
  const items =
    filter === ALL ? lead.activities : lead.activities.filter((a) => a.stage === filter);
  return (
    <section className={cn(CARD, "space-y-4")}>
      <h2 className={CAPTION}>Catatan &amp; riwayat</h2>
      <AddNoteForm leadId={lead.id} stage={lead.stage} />
      <Select value={filter} onValueChange={(v) => setFilter(v as LeadStage | typeof ALL)}>
        <SelectTrigger aria-label="Tahap catatan" className="min-h-11 w-full bg-card md:w-64">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Semua tahap</SelectItem>
          {LEAD_STAGES.map((s) => (
            <SelectItem key={s} value={s}>
              {LEAD_STAGE_LABEL[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <LeadActivityLog items={items} showStage={filter === ALL} />
    </section>
  );
}
