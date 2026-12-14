"use client";

import { Can } from "@mono/auth/react";
import { useModalParam } from "@mono/hooks/next";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@mono/ui";
import { MoreHorizontal } from "lucide-react";

import type { Milestone } from "@/features/projects/schema";
import { UAT_FORM_MODAL } from "@/features/uat/components/uat-form-modal";
import { useUat } from "@/features/uat/hooks/use-uat";
import { isOpenSession } from "@/features/uat/schema";
import {
  useCompleteMilestone,
  useReopenMilestone,
  useReorderMilestones,
  useSubmitMilestone,
} from "../hooks/use-project-mutations";
import { CONFIRM_DELETE_MODAL } from "./confirm-delete-modal";
import { MILESTONE_FORM_MODAL } from "./milestone-form-modal";
import { newTaskTarget, TASK_FORM_MODAL } from "./task-form-modal";

const MODES = [
  MILESTONE_FORM_MODAL,
  TASK_FORM_MODAL,
  CONFIRM_DELETE_MODAL,
  UAT_FORM_MODAL,
] as const;

type MilestoneManageMenuProps = {
  projectId: string;
  milestone: Milestone;
  /** All milestone ids in display order. */
  orderedIds: string[];
  /** Internal project: finish/reopen directly; no UAT and no approval request. */
  internal?: boolean;
};

/** PM-only milestone controls. */
export function MilestoneManageMenu({
  projectId,
  milestone,
  orderedIds,
  internal = false,
}: MilestoneManageMenuProps) {
  const { openModal } = useModalParam(MODES);
  const reorder = useReorderMilestones(projectId);
  const submit = useSubmitMilestone(projectId);
  const complete = useCompleteMilestone(projectId);
  const reopen = useReopenMilestone(projectId);
  const index = orderedIds.indexOf(milestone.id);
  const isFirst = index <= 0;
  const isLast = index === orderedIds.length - 1;
  const awaiting = milestone.status === "awaiting_approval";
  const uat = useUat(projectId, milestone.id, awaiting && !internal);
  const hasOpenUat = isOpenSession(uat.data?.session);
  const done = milestone.status === "approved";
  const canUat = !internal && !done;
  const canSubmit = !internal && !awaiting && !done;
  const canComplete =
    internal && (milestone.status === "pending" || milestone.status === "in_progress");
  const canReopen = internal && done;

  const move = (delta: -1 | 1) => {
    const ids = [...orderedIds];
    [ids[index], ids[index + delta]] = [ids[index + delta], ids[index]];
    reorder.mutate(ids);
  };

  return (
    <Can perm="project:manage">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className="min-h-10"
            aria-label={`Kelola ${milestone.title}`}
            data-testid="milestone-manage"
          >
            <MoreHorizontal />
            Kelola
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem
            className="min-h-10"
            onSelect={() => openModal(TASK_FORM_MODAL, newTaskTarget(milestone.id))}
          >
            Tambah task
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-10"
            onSelect={() => openModal(MILESTONE_FORM_MODAL, milestone.id)}
          >
            Ubah
          </DropdownMenuItem>
          {!isFirst && (
            <DropdownMenuItem className="min-h-10" onSelect={() => move(-1)}>
              Pindah ke atas
            </DropdownMenuItem>
          )}
          {!isLast && (
            <DropdownMenuItem className="min-h-10" onSelect={() => move(1)}>
              Pindah ke bawah
            </DropdownMenuItem>
          )}
          {canUat && (
            <DropdownMenuItem
              className="min-h-10"
              onSelect={() => openModal(UAT_FORM_MODAL, milestone.id)}
            >
              {hasOpenUat ? "Ubah sesi UAT" : "Siap UAT"}
            </DropdownMenuItem>
          )}
          {canSubmit && (
            <DropdownMenuItem className="min-h-10" onSelect={() => submit.mutate(milestone.id)}>
              Ajukan persetujuan
            </DropdownMenuItem>
          )}
          {canComplete && (
            <DropdownMenuItem className="min-h-10" onSelect={() => complete.mutate(milestone.id)}>
              Tandai selesai
            </DropdownMenuItem>
          )}
          {canReopen && (
            <DropdownMenuItem className="min-h-10" onSelect={() => reopen.mutate(milestone.id)}>
              Buka lagi
            </DropdownMenuItem>
          )}
          {/* A finished internal milestone is reopened before it can be deleted. */}
          {!canReopen && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                className="min-h-10"
                onSelect={() => openModal(CONFIRM_DELETE_MODAL, `milestone:${milestone.id}`)}
              >
                Hapus
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </Can>
  );
}

/** Ubah / hapus for one task row (PM only). */
export function TaskManageMenu({ taskId, title }: { taskId: string; title: string }) {
  const { openModal } = useModalParam(MODES);
  return (
    <Can perm="project:manage">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-10 shrink-0"
            aria-label={`Kelola task ${title}`}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            className="min-h-10"
            onSelect={() => openModal(TASK_FORM_MODAL, taskId)}
          >
            Ubah
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            className="min-h-10"
            onSelect={() => openModal(CONFIRM_DELETE_MODAL, `task:${taskId}`)}
          >
            Hapus
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </Can>
  );
}
