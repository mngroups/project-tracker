"use client";

import { useCan } from "@mono/auth/react";
import { useModalToggle } from "@mono/hooks/next";
import { Button, StatusLabel } from "@mono/ui";
import { ArrowLeft, CalendarDays, ClipboardList, ExternalLink, Pencil } from "lucide-react";
import Link from "next/link";

import { NameAvatar } from "@/components/name-avatar";
import { ProgressRing } from "@/components/progress-ring";
import { KindBadge } from "@/features/projects/components/kind-badge";
import { formatProjectDate } from "@/features/projects/helpers/format-date";
import {
  HEALTH_TONE,
  PROJECT_HEALTH_LABEL,
  PROJECT_STATUS_LABEL,
  type Project,
} from "@/features/projects/schema";
import { EXTERNAL_LINK, safeHttpUrl } from "@/lib/safe-url";
import { ContactPm } from "./contact-pm";

export function ProjectHeader({ project }: { project: Project }) {
  const canManage = useCan("project:manage");
  // Tim cannot open /calon-project (403), so the link follows the manage permission, not the id.
  const canSeeDiscovery = useCan("project.intake:manage") && !!project.intake_id;
  const [, setFormOpen] = useModalToggle("project-form", project.id);
  const isInternal = project.kind === "internal";
  return (
    <header className="relative min-w-0 overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/12 via-primary/4 to-card p-4 md:p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-primary/15 blur-3xl"
      />
      <div className="relative space-y-4 md:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
            <Link href="/projects" data-testid="project-back">
              <ArrowLeft />
              Semua project
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            {safeHttpUrl(project.staging_url) && (
              <Button asChild variant="outline" size="sm" className="bg-card/70 backdrop-blur">
                <a
                  href={safeHttpUrl(project.staging_url) ?? ""}
                  {...EXTERNAL_LINK}
                  data-testid="project-staging"
                >
                  <ExternalLink />
                  Buka staging
                </a>
              </Button>
            )}
            {canSeeDiscovery && (
              <Button asChild variant="outline" size="sm" className="bg-card/70 backdrop-blur">
                <Link href={`/calon-project/${project.intake_id}`} data-testid="project-discovery">
                  <ClipboardList />
                  Lihat Discovery
                </Link>
              </Button>
            )}
            {canManage && (
              <Button
                variant="outline"
                size="sm"
                className="bg-card/70 backdrop-blur"
                onClick={() => setFormOpen(true)}
                data-testid="project-edit"
              >
                <Pencil />
                Ubah
              </Button>
            )}
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-4 md:gap-6">
          <ProgressRing value={project.progress} size="hero" />
          <div className="min-w-0 flex-1 space-y-2 md:space-y-3">
            <div className="space-y-1">
              <p className="font-mono text-xs font-semibold tracking-wider text-primary">
                {project.code}
              </p>
              <h1 className="text-xl leading-tight font-bold tracking-tight break-words md:text-3xl">
                {project.name}
              </h1>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <StatusLabel tone={HEALTH_TONE[project.health]}>
                {PROJECT_HEALTH_LABEL[project.health]}
              </StatusLabel>
              <StatusLabel tone="default">{PROJECT_STATUS_LABEL[project.status]}</StatusLabel>
              {project.is_overdue && <StatusLabel tone="danger">Terlambat</StatusLabel>}
              <KindBadge kind={project.kind} />
              {project.target_date && (
                <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                  <CalendarDays className="size-4" aria-hidden />
                  Target {formatProjectDate(project.target_date)}
                </span>
              )}
            </div>
          </div>
        </div>

        {project.pm_name && (
          <div className="flex min-w-0 items-center justify-between gap-3 rounded-2xl bg-card/70 p-2.5 backdrop-blur md:p-4">
            <div className="flex min-w-0 items-center gap-3">
              <NameAvatar name={project.pm_name} size="sm" className="md:size-10 md:text-sm" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{project.pm_name}</p>
                <p className="text-xs text-muted-foreground md:text-sm">
                  {isInternal ? "Penanggung jawab" : "Project Manager Anda"}
                </p>
              </div>
            </div>
            {!isInternal && <ContactPm project={project} />}
          </div>
        )}
      </div>
    </header>
  );
}
