import { Button, StatusLabel } from "@mono/ui";
import { CalendarDays, ClipboardCheck, Eye, Flag } from "lucide-react";
import Link from "next/link";

import { ProgressRing } from "@/components/progress-ring";

import { formatProjectDate } from "../helpers/format-date";
import {
  HEALTH_TONE,
  PROJECT_HEALTH_LABEL,
  PROJECT_STATUS_LABEL,
  type ProjectListItem,
} from "../schema";
import { KindBadge } from "./kind-badge";

/** Phone card for the project list: ring, name and badges up top, target and the detail button below. */
export function ProjectMobileCard({ project: p }: { project: ProjectListItem }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="flex min-w-0 items-start gap-4 p-4">
        <ProgressRing value={p.progress} label={`Progres ${p.name}`} />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold tracking-wider text-primary">{p.code}</p>
            <p className="min-w-0 text-base leading-snug font-semibold break-words">{p.name}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <KindBadge kind={p.kind} />
            <StatusLabel tone={HEALTH_TONE[p.health]}>{PROJECT_HEALTH_LABEL[p.health]}</StatusLabel>
            <StatusLabel tone="default">{PROJECT_STATUS_LABEL[p.status]}</StatusLabel>
            {p.is_overdue && <StatusLabel tone="danger">Terlambat</StatusLabel>}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Flag className="size-3.5" aria-hidden />
              {p.milestone_done_count}/{p.milestone_count} milestone{" "}
              {p.kind === "internal" ? "selesai" : "disetujui"}
            </span>
            {p.awaiting_approval_count > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                <ClipboardCheck className="size-3.5" aria-hidden />
                {p.awaiting_approval_count} menunggu persetujuan
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t bg-muted/30 px-4 py-2.5">
        <span className="inline-flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarDays className="size-4 shrink-0" aria-hidden />
          <span className="truncate">Target {formatProjectDate(p.target_date)}</span>
        </span>
        <Button asChild size="sm" variant="outline" className="min-h-9 shrink-0 bg-card">
          <Link href={`/projects/${p.id}`} aria-label={`Lihat detail ${p.name}`}>
            <Eye />
            Lihat detail
          </Link>
        </Button>
      </div>
    </article>
  );
}
