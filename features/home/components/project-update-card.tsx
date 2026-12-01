import { Avatar, AvatarFallback, StatusLabel } from "@mono/ui";
import { cn } from "@mono/utils";
import { Clock } from "lucide-react";
import Link from "next/link";
import { relativeTime } from "@/features/activity/helpers/relative-time";
import type { Forecast } from "@/features/activity/schema";
import { ProjectProgress } from "@/features/projects/components/project-progress";
import { formatShortDate, formatWeekRange } from "@/features/projects/helpers/format-date";
import { HEALTH_TONE, PROJECT_HEALTH_LABEL } from "@/features/projects/schema";

import type { Home } from "../schema";

type HomeProject = Home["projects"][number];
type Summary = NonNullable<HomeProject["latest_update"]>["summary"];

const MILESTONE_VERB: Record<string, string> = {
  milestone_started: "dimulai",
  milestone_submitted: "diajukan",
  milestone_approved: "disetujui",
  milestone_changes_requested: "perlu revisi",
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function summarySentence(summary: Summary): string {
  if (summary.empty) return "Tidak ada perubahan minggu ini";
  const parts: string[] = [];
  if (summary.tasks_done > 0) parts.push(`${summary.tasks_done} task selesai.`);
  for (const m of summary.milestones) {
    const verb = MILESTONE_VERB[m.type];
    if (verb) parts.push(`Milestone “${m.title}” ${verb}.`);
  }
  return parts.length > 0 ? parts.join(" ") : "Tidak ada perubahan minggu ini";
}

function ForecastLine({ forecast }: { forecast: Forecast | null }) {
  if (forecast?.kind !== "late") return null;
  return (
    <p className="mt-2 flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300">
      <Clock className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0 break-words">
        Diperkirakan selesai {formatShortDate(forecast.date)} · sekitar {forecast.days_late} hari
        setelah target
      </span>
    </p>
  );
}

function chips(summary: Summary): string[] {
  const submitted = summary.milestones.filter((m) => m.type === "milestone_submitted").length;
  return [
    summary.tasks_done > 0 && `${summary.tasks_done} task selesai`,
    summary.files_added > 0 && `${summary.files_added} file baru`,
    submitted > 0 && `${submitted} milestone diajukan`,
  ].filter((c): c is string => !!c);
}

/** One project's latest news; the whole card links to the project. */
export function ProjectUpdateCard({ project }: { project: HomeProject }) {
  const { latest_note: note, latest_update: update } = project;
  const chipList = update ? chips(update.summary) : [];
  const delta = project.progress_delta;

  return (
    <div className="min-w-0">
      <Link
        href={`/projects/${project.id}`}
        className="block min-w-0 space-y-4 rounded-2xl border bg-card p-5 transition-colors hover:bg-muted/30 md:p-6"
      >
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {project.unseen_count > 0 && (
              <span
                role="img"
                aria-label="baru"
                className="size-2 shrink-0 rounded-full bg-primary"
              />
            )}
            <span className="line-clamp-2 min-w-0 text-lg font-semibold break-words">
              {project.name}
            </span>
            <StatusLabel tone={HEALTH_TONE[project.health]}>
              {PROJECT_HEALTH_LABEL[project.health]}
            </StatusLabel>
          </div>
          {project.unseen_count > 0 && (
            <span className="shrink-0 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
              {project.unseen_count} baru
            </span>
          )}
        </div>

        <div className="flex min-w-0 items-center gap-3">
          <ProjectProgress value={project.progress} className="flex-1" />
          {delta != null && delta > 0 && (
            <span className="text-success shrink-0 text-xs font-semibold">
              +{delta}
              <span className="max-md:hidden"> minggu ini</span>
            </span>
          )}
        </div>

        {note ? (
          <div className="flex min-w-0 items-start gap-3 rounded-xl bg-muted/50 p-4">
            <Avatar>
              <AvatarFallback>{initials(note.author_name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-sm break-words text-muted-foreground">
                <span className="font-semibold text-foreground">{note.author_name}</span>
                {` · ${note.author_role} · ${relativeTime(note.created_at)}`}
              </p>
              <p className="line-clamp-3 break-words">{note.body}</p>
            </div>
          </div>
        ) : (
          <div className="min-w-0 rounded-xl bg-muted/50 p-4">
            {update && (
              <p
                className={cn(
                  "mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase"
                )}
              >
                Ringkasan otomatis · {formatWeekRange(update.week_start)}
              </p>
            )}
            <p className="break-words">
              {update ? summarySentence(update.summary) : "Tidak ada perubahan minggu ini"}
            </p>
            {update && <ForecastLine forecast={update.summary.forecast} />}
          </div>
        )}

        {chipList.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {chipList.map((chip) => (
              <li key={chip} className="rounded-lg border px-3 py-1 text-sm">
                {chip}
              </li>
            ))}
          </ul>
        )}
      </Link>
    </div>
  );
}
