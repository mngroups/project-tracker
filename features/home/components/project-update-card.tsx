import { StatusLabel } from "@mono/ui";
import { ArrowUpRight, Clock, Sparkles, TrendingUp } from "lucide-react";
import Link from "next/link";

import { NameAvatar } from "@/components/name-avatar";
import { ProgressRing } from "@/components/progress-ring";
import { relativeTime } from "@/features/activity/helpers/relative-time";
import { summaryChips, summarySentence } from "@/features/activity/helpers/weekly-summary";
import type { Forecast } from "@/features/activity/schema";
import { formatShortDate, formatWeekRange } from "@/features/projects/helpers/format-date";
import { HEALTH_TONE, PROJECT_HEALTH_LABEL } from "@/features/projects/schema";

import type { Home } from "../schema";

type HomeProject = Home["projects"][number];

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

/** One project's latest news; the whole card links to the project. */
export function ProjectUpdateCard({ project }: { project: HomeProject }) {
  const { latest_note: note, latest_update: update } = project;
  const chipList = update ? summaryChips(update.summary) : [];
  const delta = project.progress_delta;

  return (
    <Link
      href={`/projects/${project.id}`}
      className="group block min-w-0 space-y-4 rounded-2xl border bg-card p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md md:p-6"
    >
      <div className="flex min-w-0 items-center gap-4">
        <ProgressRing value={project.progress} label={`Progres ${project.name}`} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="line-clamp-2 min-w-0 text-lg font-semibold break-words">
              {project.name}
            </span>
            <StatusLabel tone={HEALTH_TONE[project.health]}>
              {PROJECT_HEALTH_LABEL[project.health]}
            </StatusLabel>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {project.next_milestone && (
              <span className="min-w-0 break-words">
                Berikutnya: {project.next_milestone.title}
                {project.next_milestone.due_date &&
                  ` · ${formatShortDate(project.next_milestone.due_date)}`}
              </span>
            )}
            {delta != null && delta > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                <TrendingUp className="size-3.5" aria-hidden />+{delta}% dalam 7 hari
              </span>
            )}
          </div>
        </div>
        {project.unseen_count > 0 ? (
          <span className="shrink-0 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground shadow-sm">
            {project.unseen_count} baru
          </span>
        ) : (
          <ArrowUpRight
            className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 max-md:hidden"
            aria-hidden
          />
        )}
      </div>

      {note ? (
        <div className="flex min-w-0 items-start gap-3 rounded-xl bg-muted/50 p-4">
          <NameAvatar name={note.author_name} size="sm" />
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
          {update ? (
            <>
              <p className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                <Sparkles className="size-3.5" aria-hidden />
                Ringkasan pekan {formatWeekRange(update.week_start)}
              </p>
              <p className="break-words">{summarySentence(update.summary)}</p>
              <ForecastLine forecast={update.summary.forecast} />
            </>
          ) : (
            <p className="text-muted-foreground">Belum ada kabar terbaru</p>
          )}
        </div>
      )}

      {chipList.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {chipList.map((chip) => (
            <li
              key={chip}
              className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
            >
              {chip}
            </li>
          ))}
        </ul>
      )}
    </Link>
  );
}
