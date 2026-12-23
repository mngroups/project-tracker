"use client";

import { useCan } from "@mono/auth/react";
import { Button, InfoNote, Skeleton, StatusLabel, TableEmptyState } from "@mono/ui";
import { cn } from "@mono/utils";
import { ArrowLeft, Check, ExternalLink, Mail, MessageCircle, UserRound, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useState } from "react";

import { CAPTION } from "@/components/section-title";
import { AnswersView } from "@/features/intake/components/answers-view";
import { slotRangeLabel } from "@/features/intake/helpers/slots";
import { INTAKE_STATUS_LABEL } from "@/features/intake/schema";
import { AttachmentList } from "@/features/project-detail/components/attachment-list";
import type { Attachment } from "@/features/project-detail/schema";
import { formatProjectDay } from "@/features/projects/helpers/format-date";

import { getIntakeFileUrlAction } from "../actions/intakes.actions";
import { intakeName, LINK_KIND_LABEL } from "../helpers/labels";
import { whatsappLink } from "../helpers/share";
import { useIntakeDetail } from "../hooks/use-intakes";
import { type ApproveResult, INTAKE_TONE, type IntakeDetail } from "../schema";
import { ApproveIntakeModal } from "./approve-intake-modal";
import { ApproveResultModal } from "./approve-result-modal";
import { useIntakeFilePreview } from "./intake-file-preview";
import { RejectIntakeModal } from "./reject-intake-modal";

export const WAITING_COPY = "Menunggu klien mengisi formulir";
export const BOOKED_COPY = "Terjadwal di Google Calendar";
export const BOOKING_FAILED_COPY = "Belum masuk kalender: buat undangan manual";
export const MARKETING_NOTE = "Menunggu persetujuan PM";

const CARD = "min-w-0 rounded-2xl border bg-card p-5 md:p-6";

function Section({
  title,
  children,
  wideGrid = false,
}: {
  title: string;
  children: ReactNode;
  /** Four columns from xl, for a full-width card. */
  wideGrid?: boolean;
}) {
  return (
    <section className={cn(CARD, "space-y-4")}>
      <h2 className={CAPTION}>{title}</h2>
      <dl className={cn("grid min-w-0 gap-4 md:grid-cols-2", wideGrid && "xl:grid-cols-4")}>
        {children}
      </dl>
    </section>
  );
}

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cn("min-w-0 space-y-0.5", wide && "md:col-span-2")}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="break-words whitespace-pre-line">{children || "-"}</dd>
    </div>
  );
}

const asAttachment = (f: IntakeDetail["files"][number], by: string): Attachment => ({
  ...f,
  milestone_id: null,
  uploaded_by_name: by || null,
  is_internal: false,
  can_delete: false,
});

function DetailSkeleton() {
  return (
    <div data-testid="intake-detail-skeleton" className="space-y-6">
      <Skeleton className="h-40 w-full rounded-3xl" />
      <Skeleton className="h-48 w-full rounded-2xl" />
      <Skeleton className="h-48 w-full rounded-2xl" />
    </div>
  );
}

export function IntakeDetailPage({ id }: { id: string }) {
  const { data, isLoading, isError, refetch } = useIntakeDetail(id);
  const canApprove = useCan("project.intake:approve");
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [result, setResult] = useState<ApproveResult | null>(null);
  const attachments = (data?.files ?? []).map((f) => asAttachment(f, data?.contact_name ?? ""));
  const { preview, modal: previewModal } = useIntakeFilePreview(id, attachments);

  if (isLoading) return <DetailSkeleton />;
  if (isError || !data) {
    return (
      <div className="space-y-3 py-10 text-center">
        <TableEmptyState message="Calon project tidak ditemukan" />
        <div className="flex justify-center gap-2">
          <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
            Coba lagi
          </Button>
          <Button asChild variant="ghost" className="min-h-10">
            <Link href="/calon-project">Semua calon project</Link>
          </Button>
        </div>
      </div>
    );
  }

  const i = data;
  const submitted = i.status === "submitted";
  const waText = `Halo ${i.contact_name}, terima kasih sudah menghubungi kami tentang ${i.project_title}.`;

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <header className="relative min-w-0 overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/12 via-primary/4 to-card p-4 md:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-primary/15 blur-3xl"
        />
        <div className="relative space-y-4">
          <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
            <Link href="/calon-project">
              <ArrowLeft />
              Semua calon project
            </Link>
          </Button>
          <div className="min-w-0 space-y-2">
            <p className="font-mono text-xs font-semibold tracking-wider text-primary">
              {intakeName(i)}
            </p>
            <h1 className="text-xl leading-tight font-bold tracking-tight break-words md:text-3xl">
              {i.project_title || "Belum ada judul project"}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <StatusLabel tone={INTAKE_TONE[i.status]}>
                {INTAKE_STATUS_LABEL[i.status]}
              </StatusLabel>
              {i.submitted_at && (
                <span className="text-sm text-muted-foreground">
                  Diajukan {formatProjectDay(i.submitted_at)}
                </span>
              )}
              <StatusLabel tone="default">
                {i.link_kind === "invite"
                  ? `${LINK_KIND_LABEL.invite}: ${i.link_label}`
                  : LINK_KIND_LABEL[i.link_kind]}
              </StatusLabel>
            </div>
          </div>
          {i.lead_id && (
            <Button asChild variant="outline" size="sm" className="min-h-10 bg-card/70">
              <Link href={`/calon-client/${i.lead_id}`}>
                <UserRound />
                Calon client
              </Link>
            </Button>
          )}
          {submitted && (
            <div className="flex flex-wrap items-center gap-2">
              {canApprove ? (
                <Button
                  className="min-h-11"
                  onClick={() => setApproveOpen(true)}
                  data-testid="intake-approve"
                >
                  <Check />
                  Setujui
                </Button>
              ) : (
                <InfoNote type="info" description={MARKETING_NOTE} className="flex-1" />
              )}
              <Button
                variant="outline"
                className="min-h-11 bg-card/70 backdrop-blur"
                onClick={() => setRejectOpen(true)}
                data-testid="intake-reject"
              >
                <X />
                Tolak
              </Button>
            </div>
          )}
        </div>
      </header>

      {i.status === "draft" && (
        <InfoNote
          type="info"
          title={WAITING_COPY}
          description={`Link undangan: ${i.link_label}. Draf tersimpan otomatis di sini setelah klien menyimpannya.`}
        />
      )}
      {i.status === "approved" && i.project_id && (
        <section className={cn(CARD, "flex flex-wrap items-center justify-between gap-3")}>
          <div className="min-w-0">
            <p className="font-semibold">Sudah menjadi project</p>
            {i.decided_by_name && (
              <p className="text-sm text-muted-foreground">
                Disetujui oleh {i.decided_by_name}
                {i.decided_at && `, ${formatProjectDay(i.decided_at)}`}
              </p>
            )}
          </div>
          <Button asChild variant="outline" className="min-h-10">
            <Link href={`/projects/${i.project_id}`}>
              <ExternalLink />
              Buka project
            </Link>
          </Button>
        </section>
      )}
      {i.status === "rejected" && (
        <InfoNote
          type="error"
          title="Ditolak"
          description={`${i.reject_reason ?? "-"}${i.decided_by_name ? ` (${i.decided_by_name})` : ""}`}
        />
      )}

      <div>
        <Section title="Kontak" wideGrid>
          <Field label="Nama">{i.contact_name}</Field>
          <Field label="Perusahaan">{i.company_name}</Field>
          <Field label="Email">
            {i.contact_email && (
              <a
                href={`mailto:${i.contact_email}`}
                className="inline-flex items-center gap-1.5 break-all text-primary hover:underline"
              >
                <Mail className="size-4 shrink-0" aria-hidden />
                {i.contact_email}
              </a>
            )}
          </Field>
          <Field label="WhatsApp">
            {i.contact_phone && (
              <a
                href={whatsappLink(i.contact_phone, waText)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-primary hover:underline"
              >
                <MessageCircle className="size-4 shrink-0" aria-hidden />
                {i.contact_phone}
              </a>
            )}
          </Field>
          {i.meeting_start && (
            <Field label="Jadwal discovery" wide>
              <span className="flex flex-wrap items-center gap-2">
                <span>{slotRangeLabel(i.meeting_start, i.meeting_end)}</span>
                {i.booking_status === "booked" && (
                  <StatusLabel tone="success">{BOOKED_COPY}</StatusLabel>
                )}
                {i.booking_status === "failed" && (
                  <StatusLabel tone="warning">{BOOKING_FAILED_COPY}</StatusLabel>
                )}
              </span>
            </Field>
          )}
        </Section>
      </div>

      <AnswersView form={i.form} answers={i.answers} />

      <section className="space-y-3">
        <h2 className={CAPTION}>Lampiran</h2>
        {attachments.length > 0 ? (
          <AttachmentList
            items={attachments}
            onPreview={preview}
            onDownload={async (fileId) => {
              window.location.assign(await getIntakeFileUrlAction(id, fileId));
            }}
          />
        ) : (
          <p className="rounded-2xl border border-dashed py-8 text-center text-muted-foreground">
            Tidak ada lampiran.
          </p>
        )}
      </section>
      {previewModal}

      {submitted && (
        <>
          <ApproveIntakeModal
            intake={i}
            open={approveOpen}
            onClose={() => setApproveOpen(false)}
            onApproved={setResult}
          />
          <RejectIntakeModal
            intakeId={i.id}
            company={i.company_name}
            open={rejectOpen}
            onClose={() => setRejectOpen(false)}
          />
        </>
      )}
      <ApproveResultModal
        result={result}
        contact={{ name: i.contact_name, email: i.contact_email, phone: i.contact_phone }}
        onClose={() => setResult(null)}
      />
    </div>
  );
}
