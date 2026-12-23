"use client";

import { useModalToggle } from "@mono/hooks/next";
import { Button, Skeleton, StatusLabel, TableEmptyState } from "@mono/ui";
import { cn } from "@mono/utils";
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  FolderPlus,
  Mail,
  MessageCircle,
  Pencil,
  Send,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useState } from "react";

import { NameAvatar } from "@/components/name-avatar";
import { CAPTION } from "@/components/section-title";
import { useViewerId } from "@/features/auth/components/viewer-provider";
import { slotLabel } from "@/features/intake/helpers/slots";
import { INTAKE_STATUS_LABEL, type IntakeStatus } from "@/features/intake/schema";
import { BOOKED_COPY, BOOKING_FAILED_COPY } from "@/features/intakes/components/intake-detail-page";
import { SecretValue, WhatsAppButton } from "@/features/intakes/components/share-actions";
import { whatsappNumber } from "@/features/intakes/helpers/share";
import { ProjectFormModal } from "@/features/projects/components/project-form-modal";
import { formatProjectDay } from "@/features/projects/helpers/format-date";

import {
  LEAD_PLATFORM_LABEL,
  LEAD_SOURCE_LABEL,
  LEAD_STAGE_LABEL,
  SERVICE_OPTIONS,
} from "../helpers/labels";
import { useInviteLead, useLead, useTakeOverLead, useUpdateLead } from "../hooks/use-leads";
import { LEAD_STAGE_TONE, type LeadDetail, type LeadStage } from "../schema";
import { FollowUp } from "./follow-up";
import { LeadContactModal } from "./lead-contact-modal";
import { GeneralNoteCard, LeadNotesCard } from "./lead-notes";
import { LeadStageSelect } from "./lead-stage-select";
import { LostReasonModal } from "./lost-reason-modal";

const CARD = "min-w-0 rounded-2xl border bg-card p-5 md:p-6";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="break-words">{children || "-"}</dd>
    </div>
  );
}

const serviceLabel = (v: string) => SERVICE_OPTIONS.find((o) => o.value === v)?.label ?? v;

function DetailSkeleton() {
  return (
    <div data-testid="lead-detail-skeleton" className="space-y-6">
      <Skeleton className="h-40 w-full rounded-3xl" />
      <Skeleton className="h-48 w-full rounded-2xl" />
    </div>
  );
}

function InviteCard({ lead }: { lead: LeadDetail }) {
  const invite = useInviteLead(lead.id);
  const url = invite.data?.url;
  return (
    <section className={cn(CARD, "space-y-3")}>
      <h2 className={CAPTION}>Link discovery</h2>
      {url ? (
        <div className="min-w-0 space-y-3">
          <SecretValue label="Link formulir" value={url} />
          <WhatsAppButton
            phone={lead.whatsapp}
            text={`Halo ${lead.name}, silakan isi formulir kebutuhan project Anda melalui link berikut: ${url}`}
          />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Buat link formulir discovery untuk calon client ini. Link hanya ditampilkan sekali.
        </p>
      )}
      <Button
        variant={url ? "outline" : "default"}
        className="min-h-11 w-full md:w-auto"
        onClick={() => invite.mutate()}
        disabled={invite.isPending}
      >
        <Send />
        Kirim link discovery
      </Button>
    </section>
  );
}

function CreateProjectButton({ variant = "default" }: { variant?: "default" | "outline" }) {
  const [, setOpen] = useModalToggle("project-form");
  return (
    <Button variant={variant} className="min-h-11 w-full md:w-auto" onClick={() => setOpen(true)}>
      <FolderPlus />
      Buat project
    </Button>
  );
}

/** Omza and Shopify are existing products: no long discovery form, go straight to a project. */
function CommerceProjectCard() {
  return (
    <section className={cn(CARD, "space-y-3")}>
      <h2 className={CAPTION}>Project Omza/Shopify</h2>
      <p className="text-sm text-muted-foreground">
        Omza dan Shopify memakai produk yang sudah ada, jadi tidak perlu formulir discovery. Buat
        project langsung dengan template setup.
      </p>
      <CreateProjectButton />
    </section>
  );
}

export function LeadDetailPage({ id }: { id: string }) {
  const { data, isLoading, isError, refetch } = useLead(id);
  const viewerId = useViewerId();
  const update = useUpdateLead(id);
  const takeOver = useTakeOverLead(id);
  const [lostOpen, setLostOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  if (isLoading) return <DetailSkeleton />;
  if (isError || !data) {
    return (
      <div className="space-y-3 py-10 text-center">
        <TableEmptyState message="Calon client tidak ditemukan" />
        <div className="flex justify-center gap-2">
          <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
            Coba lagi
          </Button>
          <Button asChild variant="ghost" className="min-h-10">
            <Link href="/calon-client">Semua calon client</Link>
          </Button>
        </div>
      </div>
    );
  }

  const l = data;
  const digits = whatsappNumber(l.whatsapp);
  const canCreateProject = !l.project_id && l.stage !== "lost";
  const changeStage = (next: LeadStage) => {
    if (next === l.stage) return;
    if (next === "lost") setLostOpen(true);
    else update.mutate({ stage: next });
  };

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <header className="min-w-0 space-y-4 rounded-3xl border bg-gradient-to-br from-primary/12 via-primary/4 to-card p-4 md:p-8">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link href="/calon-client">
            <ArrowLeft />
            Semua calon client
          </Link>
        </Button>
        <div className="min-w-0 space-y-1">
          {l.business_name && (
            <p className="text-xs font-semibold tracking-wider text-primary">{l.business_name}</p>
          )}
          <h1 className="text-xl leading-tight font-bold tracking-tight break-words md:text-3xl">
            {l.name}
          </h1>
          <StatusLabel tone={LEAD_STAGE_TONE[l.stage]}>{LEAD_STAGE_LABEL[l.stage]}</StatusLabel>
          {l.stage === "lost" && l.lost_reason && (
            <p className="text-sm text-muted-foreground">Alasan: {l.lost_reason}</p>
          )}
        </div>
        {/* A commerce lead gets the button in its Omza/Shopify card instead. */}
        {canCreateProject && !l.platform && (
          <div>
            <CreateProjectButton />
          </div>
        )}
        <div className="grid min-w-0 gap-3 md:grid-cols-[auto_1fr] md:items-stretch">
          <div className="flex min-w-0 flex-col gap-1.5 rounded-2xl bg-card/70 p-2.5 backdrop-blur md:p-4">
            <p className="text-xs text-muted-foreground md:text-sm">Tahap</p>
            <LeadStageSelect value={l.stage} disabled={update.isPending} onChange={changeStage} />
          </div>
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl bg-card/70 p-2.5 backdrop-blur md:p-4">
            <div className="flex min-w-0 items-center gap-3">
              <NameAvatar name={l.owner_name || "-"} size="sm" className="md:size-10 md:text-sm" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{l.owner_name || "Belum ada PIC"}</p>
                <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground md:text-sm">
                  <span>PIC</span>
                  <span aria-hidden>·</span>
                  <CalendarDays className="size-3.5" aria-hidden />
                  <span>Follow up</span>
                  <FollowUp lead={l} />
                </p>
              </div>
            </div>
            {viewerId && viewerId !== l.owner_id && (
              <Button
                variant="outline"
                size="sm"
                className="min-h-10"
                onClick={() => takeOver.mutate(undefined)}
                disabled={takeOver.isPending}
              >
                <UserCheck />
                Ambil alih
              </Button>
            )}
          </div>
        </div>
      </header>

      <section className={cn(CARD, "space-y-4")}>
        <div className="flex items-center justify-between gap-3">
          <h2 className={CAPTION}>Kontak</h2>
          <Button
            variant="outline"
            size="sm"
            className="min-h-10"
            aria-label="Ubah kontak"
            onClick={() => setEditOpen(true)}
          >
            <Pencil />
            Ubah
          </Button>
        </div>
        <dl className="grid min-w-0 gap-4 md:grid-cols-2">
          <Field label="WhatsApp">
            {l.whatsapp &&
              (digits ? (
                <a
                  href={`https://wa.me/${digits}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-primary hover:underline"
                >
                  <MessageCircle className="size-4 shrink-0" aria-hidden />
                  {l.whatsapp}
                </a>
              ) : (
                l.whatsapp
              ))}
          </Field>
          <Field label="Email">
            {l.email && (
              <a
                href={`mailto:${l.email}`}
                className="inline-flex items-center gap-1.5 break-all text-primary hover:underline"
              >
                <Mail className="size-4 shrink-0" aria-hidden />
                {l.email}
              </a>
            )}
          </Field>
          <Field label="Sumber">{LEAD_SOURCE_LABEL[l.source]}</Field>
          <Field label="Platform">{l.platform ? LEAD_PLATFORM_LABEL[l.platform] : ""}</Field>
          <Field label="Layanan">{l.services.map(serviceLabel).join(", ")}</Field>
        </dl>
      </section>

      {l.platform ? canCreateProject && <CommerceProjectCard /> : <InviteCard lead={l} />}

      <section className={cn(CARD, "space-y-3")}>
        <h2 className={CAPTION}>Formulir &amp; jadwal</h2>
        {l.intakes.length === 0 && !l.project_id ? (
          <p className="text-sm text-muted-foreground">Belum ada formulir yang diisi.</p>
        ) : (
          <ul className="divide-y">
            {l.intakes.map((i) => (
              <li
                key={i.id}
                className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0 space-y-1">
                  <Button asChild variant="link" className="h-auto min-h-10 p-0">
                    <Link href={`/calon-project/${i.id}`}>
                      {i.form_version === "booking-v1"
                        ? "Booking discovery"
                        : `Formulir ${i.form_version}`}
                    </Link>
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    {INTAKE_STATUS_LABEL[i.status as IntakeStatus] ?? i.status}
                    {i.submitted_at && ` · Diajukan ${formatProjectDay(i.submitted_at)}`}
                  </p>
                  {i.meeting_start && (
                    <p className="flex flex-wrap items-center gap-2 text-sm">
                      <span>{slotLabel(i.meeting_start)}</span>
                      {i.booking_status === "booked" && (
                        <StatusLabel tone="success">{BOOKED_COPY}</StatusLabel>
                      )}
                      {i.booking_status === "failed" && (
                        <StatusLabel tone="warning">{BOOKING_FAILED_COPY}</StatusLabel>
                      )}
                    </p>
                  )}
                </div>
              </li>
            ))}
            {l.project_id && (
              <li className="py-3">
                <Button asChild variant="outline" className="min-h-10">
                  <Link href={`/projects/${l.project_id}`}>
                    <ExternalLink />
                    Project {l.project_code ?? ""}
                  </Link>
                </Button>
              </li>
            )}
          </ul>
        )}
      </section>

      <GeneralNoteCard key={l.notes} lead={l} />
      <LeadNotesCard lead={l} />

      <LostReasonModal
        open={lostOpen}
        loading={update.isPending}
        onClose={() => setLostOpen(false)}
        onConfirm={(reason) =>
          update.mutate(
            { stage: "lost", lost_reason: reason },
            { onSuccess: () => setLostOpen(false) }
          )
        }
      />
      <ProjectFormModal mode="create" lead={l} />
      <LeadContactModal lead={l} open={editOpen} onClose={() => setEditOpen(false)} />
    </div>
  );
}
