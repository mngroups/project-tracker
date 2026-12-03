"use client";

import { useCan } from "@mono/auth/react";
import { useModalParam } from "@mono/hooks/next";
import { Button } from "@mono/ui";
import { ArrowRight, ClipboardCheck } from "lucide-react";

import { formatShortDate } from "@/features/projects/helpers/format-date";
import type { Project } from "@/features/projects/schema";

import { APPROVAL_MODAL } from "./approval-modal";
import { sortMilestones } from "./milestones-tab";
import type { ProjectTab } from "./project-tabs";

const MODES = [APPROVAL_MODAL] as const;

export const awaitingMilestones = (project: Project) =>
  sortMilestones(project).filter((m) => m.status === "awaiting_approval");

const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
/** "Kamis, 5 Des": the weekday alone is ambiguous once the date is more than a week away. */
const dueLabel = (date: string) =>
  `${DAY_NAMES[new Date(`${date}T00:00:00Z`).getUTCDay()]}, ${formatShortDate(date)}`;

/** Client call-to-action: "“<title>” menunggu persetujuan Anda · tenggat Kamis, 5 Des", or a count. */
export function ApprovalBanner({
  project,
  onShowMilestones,
}: {
  project: Project;
  onShowMilestones: (tab: ProjectTab) => void;
}) {
  const canApprove = useCan("project.milestone:approve");
  const { openModal } = useModalParam(MODES);
  const awaiting = awaitingMilestones(project);
  if (!canApprove || awaiting.length === 0) return null;
  const first = awaiting[0];

  const review = () => {
    onShowMilestones("milestone");
    openModal(APPROVAL_MODAL, first.id);
  };

  return (
    <div
      data-testid="approval-banner"
      className="flex min-w-0 items-center gap-3 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-amber-50/60 to-card p-3 shadow-sm md:gap-4 md:p-5 dark:border-amber-500/35 dark:from-amber-500/15 dark:via-amber-500/5 dark:to-card"
    >
      <span className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-700 sm:inline-flex dark:text-amber-300">
        <ClipboardCheck className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug font-semibold break-words md:text-base">
          {awaiting.length === 1
            ? `“${first.title}” menunggu persetujuan Anda`
            : `${awaiting.length} milestone menunggu persetujuan Anda`}
        </p>
        {first.due_date && (
          <p className="text-xs text-muted-foreground md:text-sm">
            Tenggat {dueLabel(first.due_date)}
          </p>
        )}
      </div>
      <Button className="min-h-10 shrink-0 shadow-sm" onClick={review}>
        Tinjau
        <ArrowRight aria-hidden />
      </Button>
    </div>
  );
}
