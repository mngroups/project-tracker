"use client";

import type { StatusTone } from "@mono/ui";
import { Collapsible, CollapsibleContent, CollapsibleTrigger, StatusLabel } from "@mono/ui";
import { cn } from "@mono/utils";
import { Check, ChevronDown, Clock, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { ProjectProgress } from "@/features/projects/components/project-progress";
import { formatProjectDate, formatProjectDay } from "@/features/projects/helpers/format-date";
import type { Milestone, Task } from "@/features/projects/schema";

import { TaskRow } from "./task-row";

export const MILESTONE_STATUS_LABEL: Record<Milestone["status"], string> = {
  pending: "Belum mulai",
  in_progress: "Berjalan",
  awaiting_approval: "Menunggu persetujuan",
  approved: "Disetujui",
  changes_requested: "Perlu revisi",
};

/** On an internal project a finished milestone was completed by the team, not approved. */
export const milestoneStatusLabel = (status: Milestone["status"], internal = false) =>
  internal && status === "approved" ? "Selesai" : MILESTONE_STATUS_LABEL[status];

export const MILESTONE_STATUS_TONE: Record<Milestone["status"], StatusTone> = {
  pending: "default",
  in_progress: "info",
  awaiting_approval: "warning",
  approved: "success",
  changes_requested: "danger",
};

/** Timeline node per status: filled check when approved, a pulse while work is under way. */
function Node({ status }: { status: Milestone["status"] }) {
  const base =
    "absolute top-0.5 -left-[15px] inline-flex size-7 items-center justify-center rounded-full ring-4 ring-background";
  if (status === "approved")
    return (
      <span aria-hidden className={cn(base, "bg-emerald-500 text-white")}>
        <Check className="size-4" strokeWidth={3} />
      </span>
    );
  if (status === "awaiting_approval")
    return (
      <span aria-hidden className={cn(base, "bg-amber-400 text-amber-950")}>
        <Clock className="size-4" />
      </span>
    );
  if (status === "changes_requested")
    return (
      <span aria-hidden className={cn(base, "bg-rose-500 text-white")}>
        <RotateCcw className="size-3.5" />
      </span>
    );
  if (status === "in_progress")
    return (
      <span aria-hidden className={cn(base, "bg-primary/15")}>
        <span className="size-3 animate-pulse rounded-full bg-primary motion-reduce:animate-none" />
      </span>
    );
  return (
    <span aria-hidden className={cn(base, "border-2 border-border bg-card")}>
      <span className="size-2 rounded-full bg-muted-foreground/40" />
    </span>
  );
}

type MilestoneItemProps = {
  milestone: Milestone;
  /** Slot for manage and approve/decide controls. */
  actions?: ReactNode;
  defaultOpen?: boolean;
  /** Present once the viewer may update tasks: shows each task's checkbox. */
  onToggleTask?: (task: Task) => void;
  /** The UAT block (schedule + checklist), shown above the tasks. */
  uat?: ReactNode;
  /** Trailing controls for one task row. */
  renderTaskActions?: (task: Task) => ReactNode;
  /** The milestone belongs to an internal project ("Selesai" instead of "Disetujui"). */
  internal?: boolean;
};

/** One node of the vertical milestone timeline (rail on the left at every width). */
export function MilestoneItem({
  milestone,
  actions,
  defaultOpen = false,
  onToggleTask,
  uat,
  renderTaskActions,
  internal = false,
}: MilestoneItemProps) {
  const tasks = [...milestone.tasks].sort((a, b) => a.position - b.position);
  return (
    <li
      data-testid="milestone-item"
      data-milestone-id={milestone.id}
      className={cn(
        "relative min-w-0 border-l-2 pb-8 pl-7 last:border-transparent last:pb-0",
        milestone.status === "approved" ? "border-emerald-400/60" : "border-border"
      )}
    >
      <Node status={milestone.status} />
      <Collapsible defaultOpen={defaultOpen} className="min-w-0 space-y-3">
        <CollapsibleTrigger className="group flex min-h-10 w-full min-w-0 cursor-pointer items-start justify-between gap-2 text-left">
          <span className="min-w-0 space-y-1">
            <span className="block text-base font-semibold break-words">{milestone.title}</span>
            <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <StatusLabel tone={MILESTONE_STATUS_TONE[milestone.status]}>
                {milestoneStatusLabel(milestone.status, internal)}
              </StatusLabel>
              {milestone.due_date && <span>Tenggat {formatProjectDate(milestone.due_date)}</span>}
            </span>
          </span>
          <ChevronDown className="mt-1 size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
        <ProjectProgress value={milestone.progress} />
        <CollapsibleContent className="space-y-3">
          {milestone.description && (
            <p className="break-words text-muted-foreground">{milestone.description}</p>
          )}
          {milestone.decision_note && (
            <div className="rounded-md border bg-muted/40 p-3">
              <p className="break-words">{milestone.decision_note}</p>
              {milestone.decided_by_name && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {milestone.decided_by_name}
                  {milestone.decided_at ? ` · ${formatProjectDay(milestone.decided_at)}` : ""}
                </p>
              )}
            </div>
          )}
          {uat}
          {tasks.length === 0 ? (
            <p className="text-muted-foreground">Belum ada task</p>
          ) : (
            <ul className="divide-y">
              {tasks.map((t) => (
                <TaskRow
                  key={t.id}
                  task={t}
                  onToggle={onToggleTask}
                  actions={renderTaskActions?.(t)}
                />
              ))}
            </ul>
          )}
        </CollapsibleContent>
      </Collapsible>
      {actions && <div className="mt-3">{actions}</div>}
    </li>
  );
}
