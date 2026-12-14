"use client";

import { useCan } from "@mono/auth/react";
import { useIsMobile } from "@mono/hooks";
import { useModalToggle } from "@mono/hooks/next";
import {
  Button,
  DataTable,
  MobileCardList,
  PageHeader,
  StatusLabel,
  type TableColumn,
  TableEmptyState,
} from "@mono/ui";
import { Eye, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { formatProjectDate } from "../helpers/format-date";
import { useProjects } from "../hooks/use-projects";
import {
  HEALTH_TONE,
  PROJECT_HEALTH_LABEL,
  PROJECT_STATUS_LABEL,
  type ProjectHealth,
  type ProjectKind,
  type ProjectListItem,
  type ProjectStatus,
  projectHealthSchema,
  projectKindSchema,
  projectStatusSchema,
} from "../schema";
import { KindBadge } from "./kind-badge";
import { ProjectFilters, type ProjectFilterValues } from "./project-filters";
import { ProjectFormModal } from "./project-form-modal";
import { ProjectListSkeleton } from "./project-list-skeleton";
import { ProjectMobileCard } from "./project-mobile-card";
import { ProjectProgress } from "./project-progress";
import { ProjectSummaryTiles } from "./project-summary-tiles";

const PAGE_SIZE = 10;

function ProjectName({ project }: { project: ProjectListItem }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-2">
      <span className="min-w-0 font-medium break-words text-foreground">{project.name}</span>
      <KindBadge kind={project.kind} />
    </span>
  );
}

const DETAIL_LABEL = "Lihat detail";

function DetailButton({ project }: { project: ProjectListItem }) {
  return (
    <Button asChild variant="outline" size="sm" className="min-h-10">
      <Link href={`/projects/${project.id}`} aria-label={`${DETAIL_LABEL} ${project.name}`}>
        <Eye />
        {DETAIL_LABEL}
      </Link>
    </Button>
  );
}

function Health({ health }: { health: ProjectHealth }) {
  return <StatusLabel tone={HEALTH_TONE[health]}>{PROJECT_HEALTH_LABEL[health]}</StatusLabel>;
}

function TargetDate({ project }: { project: ProjectListItem }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      {formatProjectDate(project.target_date)}
      {project.is_overdue && <StatusLabel tone="danger">Terlambat</StatusLabel>}
    </span>
  );
}

const COLUMNS: TableColumn<ProjectListItem>[] = [
  { id: "code", header: "Kode", cell: (p) => <span className="font-mono">{p.code}</span> },
  {
    id: "name",
    header: "Nama",
    minWidth: 200,
    width: 320,
    cell: (p) => <ProjectName project={p} />,
  },
  { id: "health", header: "Kondisi", cell: (p) => <Health health={p.health} /> },
  { id: "status", header: "Status", cell: (p) => PROJECT_STATUS_LABEL[p.status] },
  {
    id: "progress",
    header: "Progres",
    minWidth: 160,
    horizontalAlign: "right",
    cell: (p) => <ProjectProgress value={p.progress} />,
  },
  { id: "target_date", header: "Target", cell: (p) => <TargetDate project={p} /> },
  {
    id: "actions",
    header: "Aksi",
    horizontalAlign: "right",
    cell: (p) => <DetailButton project={p} />,
  },
];

function parseFilters(params: URLSearchParams) {
  const page = Number(params.get("page"));
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    search: params.get("search") ?? "",
    status: projectStatusSchema.safeParse(params.get("status")).data as ProjectStatus | undefined,
    health: projectHealthSchema.safeParse(params.get("health")).data as ProjectHealth | undefined,
    kind: projectKindSchema.safeParse(params.get("kind")).data as ProjectKind | undefined,
  };
}

/** Writes filters/page to the URL without a navigation, keeping unrelated params (`modal`, …). */
function writeParams(patch: Record<string, string | number | undefined>) {
  const next = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || value === "") next.delete(key);
    else next.set(key, String(value));
  }
  const query = next.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
}

export function ProjectsPage() {
  const isMobile = useIsMobile();
  const canManage = useCan("project:manage");
  const [, setFormOpen] = useModalToggle("project-form");
  const { page, search, status, health, kind } = parseFilters(useSearchParams());

  const { data, isLoading, isError, refetch } = useProjects({
    page,
    page_size: PAGE_SIZE,
    ...(search && { search }),
    ...(status && { status }),
    ...(health && { health }),
    ...(kind && { kind }),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  const onFilterChange = (patch: Partial<ProjectFilterValues>) =>
    writeParams({ ...patch, page: undefined });

  const hasFilters = Boolean(search || status || health || kind);

  let body: React.ReactNode;
  if (isLoading) {
    body = <ProjectListSkeleton rows={PAGE_SIZE} />;
  } else if (isError) {
    body = (
      <div className="space-y-3 py-6 text-center">
        <TableEmptyState message="Gagal memuat project" />
        <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
          Coba lagi
        </Button>
      </div>
    );
  } else if (items.length === 0 && hasFilters) {
    body = (
      <div className="space-y-3 py-6 text-center">
        <TableEmptyState message="Tidak ada project yang cocok dengan filter" />
        <Button
          variant="outline"
          className="min-h-10"
          onClick={() =>
            writeParams({
              search: undefined,
              status: undefined,
              health: undefined,
              kind: undefined,
              page: undefined,
            })
          }
        >
          Hapus filter
        </Button>
      </div>
    );
  } else if (items.length === 0) {
    body = (
      <div className="space-y-3 py-6 text-center">
        <TableEmptyState message="Belum ada project" />
        {canManage && (
          <Button className="min-h-10" onClick={() => setFormOpen(true)}>
            <Plus />
            Tambah project
          </Button>
        )}
      </div>
    );
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(p) => p.id}
        renderCard={(p) => <ProjectMobileCard project={p} />}
        pagination={{
          total,
          page,
          pageSize: PAGE_SIZE,
          onChange: (next) => writeParams({ page: next }),
        }}
      />
    );
  } else {
    body = (
      <DataTable
        columns={COLUMNS}
        data={items}
        freezeRightColCount={1}
        pagination={{
          total,
          current: page,
          pageSize: PAGE_SIZE,
          onChange: (next) => writeParams({ page: next }),
        }}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Project"
        subtitle="Pantau kondisi dan progres project Anda"
        linkComponent={Link}
        actions={[
          {
            label: "Tambah Project",
            icon: <Plus className="size-4" />,
            hidden: !canManage,
            onClick: () => setFormOpen(true),
            testId: "project-add",
          },
        ]}
      />
      <ProjectSummaryTiles />
      <ProjectFilters values={{ search, status, health, kind }} onChange={onFilterChange} />
      {body}
      {canManage && <ProjectFormModal mode="create" />}
    </div>
  );
}
