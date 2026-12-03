"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFormDraft } from "@mono/hooks/form-draft";
import { useModalParam } from "@mono/hooks/next";
import { Button, DynamicModal, FloatingTextarea, Form, StickyFormFooter } from "@mono/ui";
import { ArrowRight, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";

import type { Project } from "@/features/projects/schema";
import { hasUatStage, UatPanel } from "@/features/uat/components/uat-panel";
import { scenarioProgress } from "@/features/uat/helpers/schedule";
import { useUat } from "@/features/uat/hooks/use-uat";
import { isOpenSession } from "@/features/uat/schema";

import { useAttachments, useDownloadAttachment } from "../hooks/use-attachments";
import { useApproveMilestone, useRequestMilestoneChanges } from "../hooks/use-project-mutations";
import { type ApprovalFormValues, approvalFormSchema } from "../schema";
import { AttachmentList } from "./attachment-list";
import { useFilePreview } from "./file-preview";

const HEADING = "text-sm font-semibold";

export const APPROVAL_MODAL = "approval";
const MODES = [APPROVAL_MODAL] as const;

/** Approve / request-changes dialog for one milestone; `target` is the milestone id. */
export function ApprovalModal({ project }: { project: Project }) {
  const { modal, closeModal } = useModalParam(MODES);
  const open = !!modal;
  const milestone = project.milestones.find((m) => m.id === modal?.target);
  const approve = useApproveMilestone(project.id);
  const requestChanges = useRequestMilestoneChanges(project.id);
  // A stale link or a concurrent decision must not allow deciding again.
  const decidable = milestone?.status === "awaiting_approval";
  const uat = useUat(
    project.id,
    milestone?.id ?? "",
    open && !!milestone && hasUatStage(milestone.status)
  );
  const uatSession = isOpenSession(uat.data?.session) ? uat.data?.session : null;
  const uatProgress = uatSession ? scenarioProgress(uatSession) : null;
  // The client may only sign off once every scenario has a result.
  const untested = (!!uatProgress && !uatProgress.allTested) || uat.isLoading;
  const pending = approve.isPending || requestChanges.isPending;
  const attachments = useAttachments(project.id);
  const download = useDownloadAttachment(project.id);
  const files = (attachments.data ?? []).filter(
    (a) => milestone && a.milestone_id === milestone.id
  );
  const { preview, modal: previewModal } = useFilePreview(
    project.id,
    files,
    milestone ? `File ${milestone.title}` : "File"
  );
  const next = milestone
    ? [...project.milestones]
        .sort((a, b) => a.position - b.position)
        .find((m) => m.position > milestone.position && m.status !== "approved")
    : undefined;

  const form = useForm<ApprovalFormValues>({
    resolver: zodResolver(approvalFormSchema),
    mode: "onChange",
    defaultValues: { note: "" },
  });

  const wasOpen = useRef(false);
  useEffect(() => {
    if (open && !wasOpen.current) form.reset({ note: "" });
    wasOpen.current = open;
  }, [open, form]);
  const { clearDraft } = useFormDraft(form, {
    key: open ? `approval:${modal?.target}` : null,
  });

  const close = () => {
    clearDraft();
    closeModal();
  };

  const decide = (kind: "approve" | "revise") =>
    form.handleSubmit(({ note }) => {
      if (!milestone || !decidable) return;
      if (kind === "approve" && untested) return;
      if (kind === "revise" && !note) {
        form.setError("note", { message: "Catatan revisi wajib diisi" });
        return;
      }
      const mutation = kind === "approve" ? approve : requestChanges;
      mutation.mutate({ id: milestone.id, note }, { onSuccess: close });
    })();

  const tasks = milestone ? [...milestone.tasks].sort((a, b) => a.position - b.position) : [];

  return (
    <DynamicModal
      open={open}
      onOpenChange={close}
      title="Tinjau milestone"
      description={milestone?.title}
      testId="approval-modal"
    >
      <Form {...form}>
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
          {milestone?.description && (
            <p className="break-words text-muted-foreground">{milestone.description}</p>
          )}
          {milestone && uatSession && (
            <UatPanel
              projectId={project.id}
              milestoneId={milestone.id}
              milestoneTitle={milestone.title}
            />
          )}
          {uatProgress && (
            <p data-testid="uat-summary" className="rounded-xl bg-muted/50 p-3 text-sm">
              Hasil UAT: {uatProgress.passed} lulus, {uatProgress.failed} gagal,{" "}
              {uatProgress.total - uatProgress.tested} belum diuji.{" "}
              {untested
                ? "Setujui aktif setelah semua skenario diuji."
                : "Semua skenario sudah diuji."}
            </p>
          )}
          <section className="space-y-2" aria-labelledby="approval-files">
            <h3 id="approval-files" className={HEADING}>
              Hasil kerja yang ditinjau
            </h3>
            {files.length > 0 ? (
              <AttachmentList
                items={files}
                onPreview={preview}
                downloadingId={download.isPending ? download.variables : null}
                onDownload={(id) => download.mutate(id)}
              />
            ) : (
              <p className="rounded-xl bg-muted/50 p-3 text-sm text-muted-foreground">
                Belum ada file untuk milestone ini. Tanyakan link atau file hasil kerja kepada PM
                sebelum menyetujui.
              </p>
            )}
          </section>
          {tasks.length > 0 && (
            <section className="space-y-2" aria-labelledby="approval-tasks">
              <h3 id="approval-tasks" className={HEADING}>
                Pekerjaan di milestone ini
              </h3>
              <ul className="space-y-1.5">
                {tasks.map((t) => (
                  <li key={t.id} className="flex min-w-0 items-start gap-2">
                    {t.status === "done" ? (
                      <CheckCircle2
                        className="mt-0.5 size-4 shrink-0 text-emerald-600"
                        aria-label="Selesai"
                      />
                    ) : (
                      <Circle
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                        aria-label="Belum selesai"
                      />
                    )}
                    <span className="min-w-0 break-words">{t.title}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className="flex items-start gap-2 rounded-xl bg-primary/5 p-3 text-sm">
            <ArrowRight className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span>
              {next
                ? `Setelah disetujui, tim lanjut ke “${next.title}”.`
                : "Setelah disetujui, milestone ini selesai."}{" "}
              Jika Anda meminta revisi, tim memperbaikinya lalu mengajukan ulang.
            </span>
          </p>
          <div className="space-y-2">
            <h3 className={HEADING}>Catatan untuk tim</h3>
            <p className="text-sm text-muted-foreground">
              Catatan wajib diisi jika Anda meminta revisi; opsional saat menyetujui.
            </p>
            <FloatingTextarea control={form.control} name="note" label="Catatan" maxChars={1000} />
          </div>
          {uatProgress && uatProgress.failed > 0 && (
            <ul data-testid="uat-decision-hint" className="space-y-1 text-sm text-muted-foreground">
              <li>
                Minta revisi: {uatProgress.failed} skenario gagal akan menjadi task di sprint
                berikutnya.
              </li>
              <li>Setujui: berarti menerima hasil walau ada skenario gagal.</li>
            </ul>
          )}
          <StickyFormFooter surface="modal" className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-10"
              disabled={pending || !decidable}
              onClick={() => decide("revise")}
            >
              {requestChanges.isPending && <Loader2 className="animate-spin" />}
              Minta revisi
            </Button>
            <Button
              type="button"
              className="min-h-10"
              disabled={pending || !decidable || untested}
              onClick={() => decide("approve")}
            >
              {approve.isPending && <Loader2 className="animate-spin" />}
              Setujui
            </Button>
          </StickyFormFooter>
        </form>
      </Form>
      {previewModal}
    </DynamicModal>
  );
}
