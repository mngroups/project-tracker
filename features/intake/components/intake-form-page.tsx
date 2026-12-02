"use client";

import { Button, Skeleton, StatusLabel } from "@mono/ui";
import { CheckCircle2, LinkIcon } from "lucide-react";
import { useState } from "react";

import { CAPTION } from "@/components/section-title";
import { APP_NAME } from "@/lib/app-config";

import { intakeErrorCopy, isLinkDead } from "../helpers/error-copy";
import { useIntakeLink } from "../hooks/use-intake";
import { INTAKE_STATUS_LABEL, type IntakeLinkView } from "../schema";
import { IntakeSummary } from "./intake-summary";
import { IntakeWizard } from "./intake-wizard";

export const THANK_YOU_COPY =
  "Terima kasih! Tim kami akan meninjau kebutuhan Anda dan menghubungi Anda melalui email/WhatsApp.";

function Shell({ label, children }: { label?: string; children: React.ReactNode }) {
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
            Ceritakan kebutuhan project Anda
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

function ThankYou() {
  return (
    <div role="status" className="space-y-4 rounded-3xl border bg-card p-8 text-center md:p-12">
      <CheckCircle2 className="mx-auto size-14 text-emerald-500" aria-hidden />
      <p className="text-lg font-semibold md:text-xl">{THANK_YOU_COPY}</p>
    </div>
  );
}

function Loaded({ token, view }: { token: string; view: IntakeLinkView }) {
  const [done, setDone] = useState(false);
  if (done) return <ThankYou />;
  // An invite already sent in (also after approval or rejection) is read-only.
  if (view.status && view.status !== "draft" && view.intake) {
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
  return <IntakeWizard token={token} view={view} onSubmitted={() => setDone(true)} />;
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
    <Shell label={data.label}>
      <Loaded token={token} view={data} />
    </Shell>
  );
}
