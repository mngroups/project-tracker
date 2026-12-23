"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, FloatingTextarea, Form, StatusLabel, TabBar } from "@mono/ui";
import { Pin } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { CAPTION } from "@/components/section-title";

import { LEAD_STAGE_LABEL } from "../helpers/labels";
import { useUpdateLead } from "../hooks/use-leads";
import { LEAD_STAGE_TONE, LEAD_STAGES, type LeadDetail, type LeadStage } from "../schema";
import { AddNoteForm } from "./add-note-form";
import { LeadActivityLog } from "./lead-activity-log";

const ALL = "all";
type Tab = LeadStage | typeof ALL;

const generalSchema = z.object({ notes: z.string().max(5000, "Maksimal 5000 karakter") });
type GeneralValues = z.infer<typeof generalSchema>;

/** The pinned free-text note for the whole lead: read view, "Ubah" opens the editor. */
function GeneralNote({ lead }: { lead: LeadDetail }) {
  const [editing, setEditing] = useState(false);
  const update = useUpdateLead(lead.id);
  const form = useForm<GeneralValues>({
    resolver: zodResolver(generalSchema),
    mode: "onChange",
    defaultValues: { notes: lead.notes },
  });
  const close = () => {
    form.reset({ notes: lead.notes });
    setEditing(false);
  };
  const submit = form.handleSubmit((v) =>
    update.mutate(
      { notes: v.notes.trim() },
      {
        onSuccess: (d) => {
          form.reset({ notes: d.notes });
          setEditing(false);
        },
      }
    )
  );
  const has = lead.notes.trim() !== "";

  return (
    <div className="rounded-xl border bg-muted/40 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Pin className="size-4 text-muted-foreground" aria-hidden />
          Catatan umum
        </p>
        {!editing && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-9"
            aria-label={has ? "Ubah catatan umum" : "Tambah catatan umum"}
            onClick={() => setEditing(true)}
          >
            {has ? "Ubah" : "Tambah"}
          </Button>
        )}
      </div>
      {editing ? (
        <Form {...form}>
          <form onSubmit={submit} className="mt-3 space-y-3">
            <FloatingTextarea
              control={form.control}
              name="notes"
              label="Catatan umum"
              maxChars={5000}
              rows={4}
            />
            <div className="flex flex-col gap-2 md:flex-row md:justify-end">
              <Button type="button" variant="outline" className="min-h-11" onClick={close}>
                Batal
              </Button>
              <Button
                type="submit"
                className="min-h-11"
                disabled={!form.formState.isDirty || !form.formState.isValid || update.isPending}
              >
                Simpan catatan
              </Button>
            </div>
          </form>
        </Form>
      ) : has ? (
        <p className="mt-2 text-sm break-words whitespace-pre-line">{lead.notes}</p>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">
          Info tetap tentang calon client ini, misalnya budget, produk, atau cara terbaik
          menghubunginya.
        </p>
      )}
    </div>
  );
}

/**
 * One card for everything written about a lead: the pinned general note, then the
 * history in stage tabs. The tab starts on, and follows, the active stage; new notes
 * always go to the active stage, so the composer only shows where they will land.
 */
export function LeadNotesCard({ lead }: { lead: LeadDetail }) {
  const [tab, setTab] = useState<Tab>(lead.stage);
  useEffect(() => setTab(lead.stage), [lead.stage]);

  const countOf = (s: LeadStage) => lead.activities.filter((a) => a.stage === s).length;
  const stages = LEAD_STAGES.filter((s) => s === lead.stage || countOf(s) > 0);
  const tabs = [
    { key: ALL as Tab, label: `Semua · ${lead.activities.length}` },
    ...stages.map((s) => ({ key: s as Tab, label: `${LEAD_STAGE_LABEL[s]} · ${countOf(s)}` })),
  ];
  const items = tab === ALL ? lead.activities : lead.activities.filter((a) => a.stage === tab);
  const canWrite = tab === ALL || tab === lead.stage;

  return (
    <section className="min-w-0 space-y-5 rounded-2xl border bg-card p-5 md:p-6">
      <h2 className={CAPTION}>Catatan</h2>
      <GeneralNote key={lead.notes} lead={lead} />

      <div className="space-y-4">
        <TabBar items={tabs} active={tab} onChange={setTab} aria-label="Tahap catatan" />

        {canWrite ? (
          <div className="space-y-3">
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              Catatan baru masuk ke tahap
              <StatusLabel tone={LEAD_STAGE_TONE[lead.stage]}>
                {LEAD_STAGE_LABEL[lead.stage]}
              </StatusLabel>
            </p>
            <AddNoteForm leadId={lead.id} />
          </div>
        ) : (
          <div className="flex flex-col gap-2 rounded-xl border border-dashed p-3 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
            <span>Ini riwayat tahap sebelumnya. Catatan baru masuk ke tahap aktif.</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-9"
              onClick={() => setTab(lead.stage)}
            >
              Ke tahap {LEAD_STAGE_LABEL[lead.stage]}
            </Button>
          </div>
        )}

        <LeadActivityLog items={items} showStage={tab === ALL} />
      </div>
    </section>
  );
}
