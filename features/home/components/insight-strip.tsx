import { CountUp } from "@mono/ui";
import { cn } from "@mono/utils";
import { ProjectProgress } from "@/features/projects/components/project-progress";
import { formatShortDate } from "@/features/projects/helpers/format-date";

import type { Home } from "../schema";
import { CAPTION } from "./action-list";

const TILE = "min-w-0 rounded-xl border bg-card p-4 md:border-0 md:bg-muted/50";

/** Mobile: a row of three tiles. From `md`: the "Minggu ini" card in the right column. */
export function InsightStrip({ insights }: { insights: Home["insights"] }) {
  const warn = insights.late > 0;
  return (
    <section
      aria-label="Minggu ini"
      className="min-w-0 md:space-y-4 md:rounded-2xl md:border md:bg-card md:p-6"
    >
      <h2 className={cn(CAPTION, "max-md:hidden")}>Minggu ini</h2>
      <div className="grid grid-cols-3 gap-4 md:grid-cols-2">
        <div className={TILE}>
          <p className="text-2xl font-bold">
            <CountUp value={String(insights.tasks_done_week)} />
          </p>
          <p className="text-sm text-muted-foreground">task selesai minggu ini</p>
        </div>
        <div className={TILE}>
          <p className="text-2xl font-bold">
            <CountUp value={String(insights.files_added_week)} />
          </p>
          <p className="text-sm text-muted-foreground">file baru</p>
        </div>
        <div
          className={cn(
            TILE,
            "md:col-span-2 md:flex md:items-center md:gap-3",
            warn &&
              "border-amber-200 bg-amber-50 text-amber-900 md:bg-amber-50 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-300"
          )}
          data-tone={warn ? "warning" : "default"}
        >
          <p className="text-2xl font-bold">
            {insights.on_target}/{insights.active}
          </p>
          <p className="text-sm md:text-base">
            <span className="md:hidden">sesuai target</span>
            <span className="max-md:hidden">project diperkirakan selesai sesuai target</span>
          </p>
        </div>
      </div>
    </section>
  );
}

/** Desktop-only "Project Anda" panel: progress and the next milestone per project. */
export function ProjectsOverview({ projects }: { projects: Home["projects"] }) {
  return (
    <section className="min-w-0 space-y-4 rounded-2xl border bg-card p-6 max-md:hidden">
      <h2 className={CAPTION}>Project Anda</h2>
      <ul className="space-y-4">
        {projects.map((p) => (
          <li key={p.id} className="min-w-0 space-y-1.5">
            <p className="min-w-0 font-semibold break-words">{p.name}</p>
            <ProjectProgress value={p.progress} />
            {p.next_milestone && (
              <p className="text-xs break-words text-muted-foreground">
                Berikutnya: {p.next_milestone.title}
                {p.next_milestone.due_date && ` · ${formatShortDate(p.next_milestone.due_date)}`}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
