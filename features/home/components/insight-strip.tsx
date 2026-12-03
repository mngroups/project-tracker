import { CountUp } from "@mono/ui";
import { cn } from "@mono/utils";
import { CheckCircle2, FileText, Target } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ProgressRing } from "@/components/progress-ring";
import { SectionTitle } from "@/components/section-title";
import { formatShortDate } from "@/features/projects/helpers/format-date";

import type { Home } from "../schema";

function Tile({
  icon,
  tone,
  value,
  label,
  className,
}: {
  icon: ReactNode;
  tone: string;
  value: ReactNode;
  label: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 rounded-2xl border bg-card p-4 shadow-xs", className)}>
      <span className={cn("mb-3 inline-flex size-9 items-center justify-center rounded-xl", tone)}>
        {icon}
      </span>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

/** "Perkiraan" tile: on-target share of the projects that have enough history to forecast. */
function forecastTile(insights: Home["insights"]) {
  if (insights.forecastable === 0) {
    return { value: "–", label: "Perkiraan selesai muncul setelah 7 hari data", warn: false };
  }
  return {
    value: `${insights.on_target}/${insights.forecastable}`,
    label: "project diperkirakan selesai tepat waktu",
    warn: insights.late > 0,
  };
}

/** Three tiles for the last 7 days: a row on mobile, the top of the right column from `md`. */
export function InsightStrip({ insights }: { insights: Home["insights"] }) {
  const forecast = forecastTile(insights);
  return (
    <section aria-labelledby="home-week" className="min-w-0 space-y-3">
      <SectionTitle id="home-week">7 hari terakhir</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        <Tile
          icon={<CheckCircle2 className="size-5" aria-hidden />}
          tone="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
          value={<CountUp value={String(insights.tasks_done_week)} />}
          label="task selesai"
        />
        <Tile
          icon={<FileText className="size-5" aria-hidden />}
          tone="bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
          value={<CountUp value={String(insights.files_added_week)} />}
          label="file baru"
        />
        <Tile
          icon={<Target className="size-5" aria-hidden />}
          tone={
            forecast.warn
              ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
              : "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300"
          }
          value={forecast.value}
          label={forecast.label}
          className="col-span-2"
        />
      </div>
    </section>
  );
}

/** Desktop-only "Project Anda" panel: a ring and the next milestone per project. */
export function ProjectsOverview({ projects }: { projects: Home["projects"] }) {
  return (
    <section
      aria-labelledby="home-projects"
      className="min-w-0 space-y-4 rounded-2xl border bg-card p-5 shadow-xs max-md:hidden"
    >
      <SectionTitle id="home-projects">Project Anda</SectionTitle>
      <ul className="-mx-2 space-y-1">
        {projects.map((p) => (
          <li key={p.id}>
            <Link
              href={`/projects/${p.id}`}
              className="flex min-w-0 items-center gap-3 rounded-xl p-2 transition-colors hover:bg-muted/60"
            >
              <ProgressRing value={p.progress} size="sm" label={`Progres ${p.name}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{p.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {p.next_milestone
                    ? `Berikutnya: ${p.next_milestone.title}${
                        p.next_milestone.due_date
                          ? ` · ${formatShortDate(p.next_milestone.due_date)}`
                          : ""
                      }`
                    : "Tidak ada milestone berikutnya"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
