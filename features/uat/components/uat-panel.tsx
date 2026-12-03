"use client";

import { useCan } from "@mono/auth/react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Skeleton,
  StatusLabel,
  Textarea,
} from "@mono/ui";
import { cn } from "@mono/utils";
import {
  CalendarPlus,
  CheckCircle2,
  CircleDashed,
  ExternalLink,
  Loader2,
  Video,
  XCircle,
} from "lucide-react";
import { useState } from "react";

import { formatProjectDate } from "@/features/projects/helpers/format-date";
import { EXTERNAL_LINK, safeHttpUrl } from "@/lib/safe-url";

import { formatUatWhen, googleCalendarUrl, scenarioProgress } from "../helpers/schedule";
import { useDownloadIcs, useSetScenarioResult, useUat } from "../hooks/use-uat";
import { isOpenSession, type Scenario, type UatSession } from "../schema";

const STATUS_LABEL: Record<UatSession["status"], string> = {
  scheduled: "Terjadwal",
  in_review: "Sedang diuji",
  passed: "Lulus",
  failed: "Ada temuan",
  cancelled: "Dibatalkan",
};
const STATUS_TONE = {
  scheduled: "info",
  in_review: "warning",
  passed: "success",
  failed: "danger",
  cancelled: "default",
} as const;

const linkBtn = "min-h-10";

/** "Gabung meeting", "Buka staging" and "Tambah ke kalender" for one session. */
export function UatLinks({
  projectId,
  session,
  stagingUrl,
  milestoneTitle,
}: {
  projectId: string;
  session: UatSession;
  stagingUrl: string | null;
  milestoneTitle: string;
}) {
  const ics = useDownloadIcs(projectId);
  const meetingUrl = safeHttpUrl(session.meeting_url);
  const staging = safeHttpUrl(stagingUrl);
  const gcal = googleCalendarUrl(
    { ...session, meeting_url: meetingUrl },
    { title: `UAT ${milestoneTitle}`, stagingUrl: staging }
  );
  return (
    <div className="flex flex-wrap gap-2">
      {meetingUrl && (
        <Button asChild className={linkBtn}>
          <a href={meetingUrl} {...EXTERNAL_LINK}>
            <Video />
            Gabung meeting
          </a>
        </Button>
      )}
      {staging && (
        <Button asChild variant="outline" className={linkBtn}>
          <a href={staging} {...EXTERNAL_LINK}>
            <ExternalLink />
            Buka staging
          </a>
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className={linkBtn}>
            <CalendarPlus />
            Tambah ke kalender
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem className="min-h-10" asChild>
            <a href={gcal} {...EXTERNAL_LINK}>
              Google Calendar
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-10"
            disabled={ics.isPending}
            onSelect={() => ics.mutate(session.id)}
          >
            Unduh file .ics
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function ResultIcon({ result }: { result: Scenario["result"] }) {
  if (result === "passed")
    return <CheckCircle2 className="size-5 text-emerald-600" aria-label="Lulus" />;
  if (result === "failed") return <XCircle className="size-5 text-rose-600" aria-label="Gagal" />;
  return <CircleDashed className="size-5 text-muted-foreground" aria-label="Belum diuji" />;
}

function ScenarioRow({
  projectId,
  session,
  scenario,
  canTest,
}: {
  projectId: string;
  session: UatSession;
  scenario: Scenario;
  canTest: boolean;
}) {
  const record = useSetScenarioResult(projectId);
  const [failing, setFailing] = useState(false);
  const [note, setNote] = useState(scenario.client_note ?? "");
  const [error, setError] = useState("");

  const pass = () => {
    setFailing(false);
    record.mutate({ sessionId: session.id, scenarioId: scenario.id, result: "passed" });
  };
  const submitFail = () => {
    if (!note.trim()) {
      setError("Catatan wajib diisi jika skenario gagal");
      return;
    }
    setError("");
    record.mutate(
      { sessionId: session.id, scenarioId: scenario.id, result: "failed", note },
      { onSuccess: () => setFailing(false) }
    );
  };

  return (
    <li className="space-y-2 py-3" data-testid="uat-scenario">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 shrink-0">
          <ResultIcon result={scenario.result} />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-medium break-words">{scenario.title}</p>
          {scenario.steps && (
            <p className="text-sm break-words text-muted-foreground">{scenario.steps}</p>
          )}
          {scenario.result === "failed" && scenario.client_note && !failing && (
            <p className="rounded-md bg-rose-50 p-2 text-sm break-words dark:bg-rose-500/10">
              {scenario.client_note}
            </p>
          )}
          {scenario.tested_by_name && (
            <p className="text-xs text-muted-foreground">Diuji oleh {scenario.tested_by_name}</p>
          )}
        </div>
      </div>
      {canTest && (
        <div className="flex flex-wrap gap-2 pl-8">
          <Button
            type="button"
            size="sm"
            variant={scenario.result === "passed" ? "default" : "outline"}
            className="min-h-10"
            disabled={record.isPending}
            aria-pressed={scenario.result === "passed"}
            aria-label={`Lulus: ${scenario.title}`}
            onClick={pass}
          >
            Lulus
          </Button>
          <Button
            type="button"
            size="sm"
            variant={scenario.result === "failed" || failing ? "destructive" : "outline"}
            className="min-h-10"
            disabled={record.isPending}
            aria-pressed={scenario.result === "failed"}
            aria-label={`Gagal: ${scenario.title}`}
            onClick={() => setFailing(true)}
          >
            Gagal
          </Button>
        </div>
      )}
      {canTest && failing && (
        <div className="space-y-2 pl-8">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={1000}
            rows={3}
            aria-label={`Catatan kegagalan: ${scenario.title}`}
            placeholder="Apa yang tidak berjalan sesuai harapan?"
          />
          <p className="text-xs text-muted-foreground">
            Lampirkan tangkapan layar lewat tab File pada milestone ini.
          </p>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              className="min-h-10"
              disabled={record.isPending}
              onClick={submitFail}
            >
              {record.isPending && <Loader2 className="animate-spin" />}
              Simpan hasil
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="min-h-10"
              onClick={() => setFailing(false)}
            >
              Batal
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

/** Whether a milestone in this status can have a UAT session worth fetching. */
export const hasUatStage = (status: string) =>
  status === "awaiting_approval" || status === "approved" || status === "changes_requested";

/**
 * The UAT block of a milestone: schedule card, links, the scenario checklist and progress.
 * Clients with `project.milestone:approve` can record Lulus/Gagal while the session is open.
 */
export function UatPanel({
  projectId,
  milestoneId,
  milestoneTitle,
  className,
}: {
  projectId: string;
  milestoneId: string;
  milestoneTitle: string;
  className?: string;
}) {
  const { data, isLoading } = useUat(projectId, milestoneId);
  const canApprove = useCan("project.milestone:approve");
  if (isLoading)
    return <Skeleton data-testid="uat-skeleton" className={cn("h-32 w-full", className)} />;
  const session = data?.session;
  if (!session) return null;
  const open = isOpenSession(session);
  const progress = scenarioProgress(session);
  const stagingUrl = data.effective_staging_url;
  const version = data.effective_build_version;

  return (
    <section
      aria-label={`UAT ronde ${session.round}`}
      data-testid="uat-panel"
      className="space-y-3 rounded-2xl border bg-card p-3 md:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">UAT ronde {session.round}</h3>
        <StatusLabel tone={STATUS_TONE[session.status]}>{STATUS_LABEL[session.status]}</StatusLabel>
      </div>
      <div className="space-y-1 text-sm">
        <p className="font-medium" data-testid="uat-when">
          {formatUatWhen(session.starts_at)} · {session.duration_minutes} menit
        </p>
        {version && <p className="text-muted-foreground">Versi {version}</p>}
        {session.review_until && (
          <p className="text-muted-foreground">
            Uji mandiri sampai {formatProjectDate(session.review_until)}
          </p>
        )}
        {session.notes && <p className="break-words text-muted-foreground">{session.notes}</p>}
      </div>
      {open && (
        <UatLinks
          projectId={projectId}
          session={session}
          stagingUrl={stagingUrl}
          milestoneTitle={milestoneTitle}
        />
      )}
      <div className="space-y-1">
        <p className="text-sm font-semibold" data-testid="uat-progress">
          {progress.tested}/{progress.total} diuji
        </p>
        {progress.total === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada skenario uji.</p>
        ) : (
          <ul className="divide-y">
            {session.scenarios.map((s) => (
              <ScenarioRow
                key={s.id}
                projectId={projectId}
                session={session}
                scenario={s}
                canTest={open && canApprove}
              />
            ))}
          </ul>
        )}
      </div>
      {data.earlier_rounds.length > 0 && (
        <ul className="space-y-0.5 border-t pt-2 text-xs text-muted-foreground">
          {data.earlier_rounds.map((r) => (
            <li key={r.id}>
              Ronde {r.round} · {STATUS_LABEL[r.status]} · {r.passed_count} lulus, {r.failed_count}{" "}
              gagal dari {r.scenario_count}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
