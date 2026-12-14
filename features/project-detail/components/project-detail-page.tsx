"use client";

import { ApiError } from "@mono/auth";
import { useCan } from "@mono/auth/react";
import { useModalParam } from "@mono/hooks/next";
import { Button, TableEmptyState } from "@mono/ui";
import Link from "next/link";
import { useEffect } from "react";
import { useMarkSeen } from "@/features/activity/hooks/use-activity";
import { BillingTab } from "@/features/billing/components/billing-tab";
import { useProjectBilling } from "@/features/billing/hooks/use-billing";
import { useHome } from "@/features/home/hooks/use-home";
import { ProjectFormModal } from "@/features/projects/components/project-form-modal";
import { useProject } from "@/features/projects/hooks/use-projects";
import { ActivityTab } from "./activity-tab";
import { ApprovalBanner } from "./approval-banner";
import { APPROVAL_MODAL, ApprovalModal } from "./approval-modal";
import { FilesTab } from "./files-tab";
import { MilestonesTab } from "./milestones-tab";
import { NoteFormModal } from "./note-form-modal";
import { OverviewTab } from "./overview-tab";
import { ProjectDetailSkeleton } from "./project-detail-skeleton";
import { ProjectHeader } from "./project-header";
import { ProjectTabs, useProjectTab } from "./project-tabs";

export function ProjectDetailPage({ id }: { id: string }) {
  const { data: project, isLoading, isError, error, refetch } = useProject(id);
  const [requestedTab, setTab] = useProjectTab();
  const canManage = useCan("project:manage");
  const canManageBilling = useCan("project.billing:manage");
  // An internal project has no billing at all.
  const isInternal = project?.kind === "internal";
  // Others learn from the billing itself whether there is anything to show.
  const { data: billing } = useProjectBilling(id, !!project && !isInternal && !canManageBilling);
  const showBilling =
    !!project &&
    !isInternal &&
    (canManageBilling ||
      (!!billing && (billing.contract_value !== null || billing.invoices.length > 0)));
  const tab = requestedTab === "pembayaran" && !showBilling ? "ringkasan" : requestedTab;
  const canApprove = useCan("project.milestone:approve");
  const { openModal } = useModalParam([APPROVAL_MODAL] as const);
  const { data: home } = useHome();
  const { mutate: markSeen } = useMarkSeen(id);
  const loaded = !!project;
  const unseen = home?.projects.find((p) => p.id === id)?.unseen_count ?? 0;

  // Marks the project seen once it has been on screen for 3 s; leaving earlier does not.
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => markSeen(), 3000);
    return () => clearTimeout(timer);
  }, [loaded, markSeen]);

  if (isLoading) return <ProjectDetailSkeleton />;

  if (isError || !project) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <div className="space-y-4 py-10 text-center">
          <p className="text-lg font-medium">Project tidak ditemukan</p>
          <Link href="/projects" className="text-sm text-primary hover:underline">
            Kembali ke daftar project
          </Link>
        </div>
      );
    }
    return (
      <div className="space-y-4 py-10 text-center">
        <TableEmptyState message="Gagal memuat project" />
        <Button variant="outline" onClick={() => refetch()}>
          Coba lagi
        </Button>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <ProjectHeader project={project} />
      <ApprovalBanner project={project} onShowMilestones={setTab} />
      <div className="sticky top-0 z-20 -mx-4 bg-background/90 px-4 backdrop-blur md:static md:mx-0 md:bg-transparent md:px-0 md:backdrop-blur-none">
        <ProjectTabs value={tab} onChange={setTab} unseenCount={unseen} showBilling={showBilling} />
      </div>
      {tab === "ringkasan" && <OverviewTab project={project} />}
      {tab === "aktivitas" && <ActivityTab projectId={project.id} />}
      {tab === "milestone" && (
        <MilestonesTab
          project={project}
          renderMilestoneActions={(m) =>
            canApprove && m.status === "awaiting_approval" ? (
              <Button
                className="min-h-10"
                aria-label={`Tinjau ${m.title}`}
                onClick={() => openModal(APPROVAL_MODAL, m.id)}
              >
                Tinjau
              </Button>
            ) : null
          }
        />
      )}
      {tab === "file" && <FilesTab project={project} />}
      {tab === "pembayaran" && <BillingTab project={project} />}
      {canApprove && <ApprovalModal project={project} />}
      {canManage && <NoteFormModal projectId={project.id} />}
      {canManage && <ProjectFormModal mode="edit" project={project} />}
    </div>
  );
}
