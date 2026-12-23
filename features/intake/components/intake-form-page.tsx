"use client";

import { Button, Skeleton, StatusLabel } from "@mono/ui";
import { CheckCircle2, LinkIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { CAPTION } from "@/components/section-title";
import { APP_NAME } from "@/lib/app-config";

import { intakeErrorCopy, isLinkDead } from "../helpers/error-copy";
import { slotLabel } from "../helpers/slots";
import { useIntakeLink } from "../hooks/use-intake";
import { type Answers, INTAKE_STATUS_LABEL, type IntakeLinkView, SLOT_ID } from "../schema";
import { AnswersView } from "./answers-view";
import { IntakeSummary } from "./intake-summary";
import { IntakeWizard } from "./intake-wizard";

export const THANK_YOU_COPY =
  "Terima kasih! Tim kami akan meninjau kebutuhan Anda dan menghubungi Anda melalui email/WhatsApp.";
export const REPLY_COPY = "Kami balas dalam 1×24 jam";

/** "Didukung oleh" + the Project Tracker logo, muted, at the bottom of every public page. */
function PoweredBy() {
  return (
    <footer
      data-testid="powered-by"
      className="mx-auto flex w-full max-w-3xl items-center justify-center gap-2 px-4 pt-2 text-xs text-muted-foreground"
    >
      <span>Didukung oleh</span>
      <Image
        src="/brand/logo.png"
        alt={APP_NAME}
        width={1200}
        height={323}
        className="h-auto max-h-6 w-auto opacity-70"
      />
    </footer>
  );
}

function Shell({
  label,
  title = "Ceritakan kebutuhan project Anda",
  children,
}: {
  label?: string;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-muted/30 pb-[calc(2rem+var(--safe-bottom))]">
      <header className="relative overflow-hidden border-b bg-gradient-to-br from-primary/15 via-primary/5 to-card">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-primary/20 blur-3xl"
        />
        <div className="relative mx-auto w-full max-w-3xl min-w-0 space-y-2 px-4 py-6 md:px-8 md:py-10">
          <p className={CAPTION}>{APP_NAME}</p>
          <h1 className="text-2xl leading-tight font-bold tracking-tight break-words md:text-4xl">
            {title}
          </h1>
          {label && (
            <p className="inline-flex max-w-full items-center gap-1.5 text-sm text-muted-foreground md:text-base">
              <LinkIcon className="size-4 shrink-0" aria-hidden />
              <span className="min-w-0 break-words" data-testid="intake-label">
                {label}
              </span>
            </p>
          )}
        </div>
      </header>
      <div className="mx-auto w-full max-w-3xl min-w-0 px-4 py-6 md:px-8 md:py-8">{children}</div>
      <PoweredBy />
    </main>
  );
}

function Message({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div role="status" className="space-y-3 rounded-3xl border bg-card p-8 text-center">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </div>
  );
}

export const BOOKED_COPY =
  "Jadwal discovery kamu sudah tercatat. Undangan kalender dikirim ke email kamu.";

/** Without a bookable slot (calendar not connected) the client sent day/time preferences instead. */
export const NO_SLOT_COPY =
  "Terima kasih, data kamu sudah kami terima. Tim kami akan menghubungi kamu lewat WhatsApp untuk mengatur jadwal discovery.";

function BookingDone({ answers }: { answers: Answers }) {
  const slot = answers[SLOT_ID];
  const booked = typeof slot === "string" && slot !== "";
  return (
    <div
      role="status"
      data-testid="booking-done"
      className="space-y-3 rounded-3xl border bg-card p-8 text-center md:p-12"
    >
      <CheckCircle2 className="mx-auto size-14 text-emerald-500" aria-hidden />
      <p className="text-lg font-semibold md:text-xl">{booked ? BOOKED_COPY : NO_SLOT_COPY}</p>
      {booked && <p className="text-muted-foreground">{slotLabel(slot)}</p>}
    </div>
  );
}

function ThankYou({ view, answers }: { view: IntakeLinkView; answers: Answers }) {
  if (view.kind === "booking") return <BookingDone answers={answers} />;
  return (
    <div className="space-y-6">
      <div role="status" className="space-y-3 rounded-3xl border bg-card p-8 text-center md:p-12">
        <CheckCircle2 className="mx-auto size-14 text-emerald-500" aria-hidden />
        <p className="text-lg font-semibold md:text-xl">{THANK_YOU_COPY}</p>
        <p className="text-muted-foreground">{REPLY_COPY}</p>
      </div>
      <div className="space-y-3">
        <h2 className={CAPTION}>Ringkasan jawaban Anda</h2>
        <AnswersView form={view.form} answers={answers} />
      </div>
    </div>
  );
}

function Loaded({ token, view }: { token: string; view: IntakeLinkView }) {
  const [done, setDone] = useState<Answers | null>(null);
  if (done) return <ThankYou view={view} answers={done} />;
  // An invite already sent in (also after approval or rejection) is read-only.
  if (view.status && view.status !== "draft") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Status pengajuan</span>
          <StatusLabel
            tone={
              view.status === "rejected"
                ? "danger"
                : view.status === "approved"
                  ? "success"
                  : "info"
            }
          >
            {INTAKE_STATUS_LABEL[view.status]}
          </StatusLabel>
        </div>
        <IntakeSummary view={view} />
      </div>
    );
  }
  return <IntakeWizard token={token} view={view} onSubmitted={setDone} />;
}

export function IntakeFormPage({ token }: { token: string }) {
  const { data, isLoading, error, refetch } = useIntakeLink(token);

  if (isLoading) {
    return (
      <Shell>
        <div data-testid="intake-skeleton" className="space-y-4">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-72 w-full rounded-3xl" />
        </div>
      </Shell>
    );
  }
  if (error || !data) {
    return (
      <Shell>
        <Message title={intakeErrorCopy(error)}>
          {!isLinkDead(error) && (
            <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
              Coba lagi
            </Button>
          )}
        </Message>
      </Shell>
    );
  }
  return (
    <Shell
      label={data.kind === "booking" ? undefined : data.label}
      title={data.kind === "booking" ? "Jadwalkan sesi discovery" : undefined}
    >
      <Loaded token={token} view={data} />
    </Shell>
  );
}
