"use client";

import { CountUp, Skeleton, StatusLabel } from "@mono/ui";
import { cn } from "@mono/utils";
import { CalendarCheck, Gauge, TrendingUp, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { CAPTION } from "@/components/section-title";
import { useInsights } from "@/features/activity/hooks/use-activity";
import type { Forecast } from "@/features/activity/schema";
import { formatProjectDate, formatShortDate } from "@/features/projects/helpers/format-date";
import type { Project } from "@/features/projects/schema";

function Card({
  label,
  testId,
  icon,
  tone,
  className,
  children,
}: {
  label: string;
  testId: string;
  icon: ReactNode;
  tone: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-testid={testId}
      className={cn("min-w-0 space-y-3 rounded-2xl border bg-card p-4 shadow-xs md:p-6", className)}
    >
      <div className="flex items-center gap-2">
        <span className={cn("inline-flex size-8 items-center justify-center rounded-lg", tone)}>
          {icon}
        </span>
        <h2 className={CAPTION}>{label}</h2>
      </div>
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
    <Card
      label="Perkiraan selesai"
      testId="insight-forecast"
      icon={<CalendarCheck className="size-4" aria-hidden />}
      tone="bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300"
    >
      {forecast.kind === "insufficient" ? (
        <p className="text-sm text-muted-foreground">
          Perkiraan muncul setelah progres tercatat selama 7 hari
        </p>
      ) : (
        <>
          <p className="text-lg font-semibold md:text-2xl">{formatProjectDate(forecast.date)}</p>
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
      <div
        data-testid="insights-skeleton"
        className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4"
      >
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl last:col-span-2 md:last:col-span-1" />
        ))}
      </div>
    );
  }

  const delta = insights.progress_delta;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
      <Card
        label="Progres"
        testId="insight-progress"
        icon={<Gauge className="size-4" aria-hidden />}
        tone="bg-primary/10 text-primary"
      >
        <div className="flex flex-wrap items-baseline gap-x-3">
          <p className="text-2xl font-semibold tabular-nums md:text-3xl">
            <CountUp value={`${Math.round(insights.progress)}%`} />
          </p>
          {delta != null && delta > 0 && (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              <TrendingUp className="size-4" aria-hidden />+{delta}% dalam 7 hari
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {project.milestone_done_count} dari {project.milestone_count} milestone{" "}
          {project.kind === "internal" ? "selesai" : "disetujui"}
        </p>
      </Card>

      <Card
        label="7 hari terakhir"
        testId="insight-week"
        className="col-span-2 max-md:order-last md:col-span-1"
        icon={<Zap className="size-4" aria-hidden />}
        tone="bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
      >
        <div className="grid grid-cols-3 gap-3">
          <Count value={insights.week.tasks_done} label="task selesai" />
          <Count value={insights.week.files_added} label="file baru" />
          <Count value={insights.week.milestones_moved} label="kabar milestone" />
        </div>
      </Card>

      {insights.forecast && <ForecastCard forecast={insights.forecast} project={project} />}
    </div>
  );
}
