import { cn } from "@mono/utils";
import type { ReactNode } from "react";

import {
  formatProjectDate,
  formatProjectDateTime,
  formatProjectDay,
} from "@/features/projects/helpers/format-date";
import type { Project } from "@/features/projects/schema";

import { scheduleLabel, scheduleState } from "../helpers/schedule";
import { ClientAccessPanel } from "./client-access-panel";
import { DeliveryTimeline } from "./delivery-timeline";
import { LatestUpdateCard } from "./latest-update-card";
import { ProjectInsights } from "./project-insights";

const TILE = "min-w-0 rounded-2xl border bg-card p-5 md:p-6";
const CAPTION = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={cn(TILE, "space-y-3")}>
      <h2 className={CAPTION}>{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "danger" }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-3">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className={cn("min-w-0 text-right font-medium break-words", tone && "text-destructive")}>
        {value}
      </dd>
    </div>
  );
}

export function OverviewTab({ project }: { project: Project }) {
  const isInternal = project.kind === "internal";
  const schedule = scheduleState(project);
  const changesRequested = project.milestones.filter(
    (m) => m.status === "changes_requested"
  ).length;

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <LatestUpdateCard projectId={project.id} />
      <ProjectInsights project={project} />

      <DeliveryTimeline project={project} />

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Jadwal">
          <dl className="space-y-2" data-testid="schedule">
            <Row label="Mulai" value={formatProjectDate(project.start_date)} />
            <Row label="Target" value={formatProjectDate(project.target_date)} />
            {project.completed_at && (
              <Row label="Selesai pada" value={formatProjectDay(project.completed_at)} />
            )}
            <Row
              label="Sisa waktu"
              value={scheduleLabel(schedule)}
              tone={schedule.kind === "overdue" ? "danger" : undefined}
            />
            <Row label="Diperbarui" value={formatProjectDateTime(project.updated_at)} />
          </dl>
        </Panel>

        {isInternal ? (
          <Panel title="Milestone">
            <dl className="space-y-2" data-testid="milestone-summary">
              <Row
                label="Selesai"
                value={`${project.milestone_done_count} dari ${project.milestone_count}`}
              />
            </dl>
          </Panel>
        ) : (
          <Panel title="Persetujuan">
            <dl className="space-y-2" data-testid="approval-summary">
              <Row label="Menunggu persetujuan" value={String(project.awaiting_approval_count)} />
              <Row
                label="Perlu revisi"
                value={String(changesRequested)}
                tone={changesRequested > 0 ? "danger" : undefined}
              />
              <Row
                label="Disetujui"
                value={`${project.milestone_done_count} dari ${project.milestone_count}`}
              />
            </dl>
          </Panel>
        )}
      </div>

      {!isInternal && <ClientAccessPanel projectId={project.id} />}

      {project.description && (
        <Panel title="Deskripsi">
          <p className="break-words whitespace-pre-line text-muted-foreground">
            {project.description}
          </p>
        </Panel>
      )}
    </div>
  );
}
