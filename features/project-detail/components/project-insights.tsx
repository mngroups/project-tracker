"use client";

import { CountUp, Skeleton, StatusLabel } from "@mono/ui";
import type { ReactNode } from "react";

import { useInsights } from "@/features/activity/hooks/use-activity";
import type { Forecast } from "@/features/activity/schema";
import { formatProjectDate, formatShortDate } from "@/features/projects/helpers/format-date";
import type { Project } from "@/features/projects/schema";

const CAPTION = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

function Card({ label, testId, children }: { label: string; testId: string; children: ReactNode }) {
  return (
    <div data-testid={testId} className="min-w-0 space-y-2 rounded-2xl border bg-card p-5 md:p-6">
      <h2 className={CAPTION}>{label}</h2>
      {children}
    </div>
  );
}

function Count({ value, label }: { value: number; label: string }) {
  return (
    <div className="min-w-0">
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

function ForecastCard({ forecast, project }: { forecast: Forecast; project: Project }) {
  const target = project.target_date ? `target ${formatShortDate(project.target_date)}` : null;
  return (
    <Card label="Perkiraan selesai" testId="insight-forecast">
      {forecast.kind === "insufficient" ? (
        <p className="text-sm text-muted-foreground">Belum cukup data untuk perkiraan</p>
      ) : (
        <>
          <p className="text-2xl font-semibold">{formatProjectDate(forecast.date)}</p>
          <div className="flex flex-wrap items-center gap-2">
            {forecast.kind === "on_target" ? (
              <StatusLabel tone="success">Sesuai target</StatusLabel>
            ) : (
              <StatusLabel tone={forecast.severe ? "warning" : "default"}>
                Sekitar {forecast.days_late} hari setelah target
              </StatusLabel>
            )}
            {target && <span className="text-sm text-muted-foreground">{target}</span>}
          </div>
        </>
      )}
    </Card>
  );
}

/** Progress (with weekly delta), the last 7 days and the completion forecast. */
export function ProjectInsights({ project }: { project: Project }) {
  const { data: insights, isLoading } = useInsights(project.id);

  if (isLoading || !insights) {
    return (
      <div data-testid="insights-skeleton" className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    );
  }

  const delta = insights.progress_delta;
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card label="Progres" testId="insight-progress">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <p className="text-3xl font-semibold tabular-nums">
            <CountUp value={`${Math.round(insights.progress)}%`} />
          </p>
          {delta != null && delta > 0 && (
            <span className="text-success text-sm font-semibold">+{delta} minggu ini</span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {project.milestone_done_count} dari {project.milestone_count} milestone disetujui
        </p>
      </Card>

      <Card label="7 hari terakhir" testId="insight-week">
        <div className="flex gap-6">
          <Count value={insights.week.tasks_done} label="task selesai" />
          <Count value={insights.week.files_added} label="file baru" />
          <Count value={insights.week.milestones_moved} label="milestone" />
        </div>
      </Card>

      {insights.forecast && <ForecastCard forecast={insights.forecast} project={project} />}
    </div>
  );
}
