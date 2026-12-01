"use client";

import { Button, TableEmptyState } from "@mono/ui";
import { cn } from "@mono/utils";

import { useProjectSummary } from "../hooks/use-projects";
import { PROJECT_HEALTH_LABEL, PROJECT_STATUS_LABEL, type ProjectSummary } from "../schema";
import { SummaryTilesSkeleton } from "./project-list-skeleton";

const TILES: { key: keyof ProjectSummary; label: string; accent: string }[] = [
  { key: "total", label: "Total", accent: "text-foreground" },
  {
    key: "on_track",
    label: PROJECT_HEALTH_LABEL.on_track,
    accent: "text-emerald-600 dark:text-emerald-400",
  },
  {
    key: "at_risk",
    label: PROJECT_HEALTH_LABEL.at_risk,
    accent: "text-amber-600 dark:text-amber-400",
  },
  {
    key: "off_track",
    label: PROJECT_HEALTH_LABEL.off_track,
    accent: "text-red-600 dark:text-red-400",
  },
  { key: "completed", label: PROJECT_STATUS_LABEL.completed, accent: "text-foreground" },
  { key: "awaiting_approval", label: "Menunggu persetujuan", accent: "text-primary" },
];

export function ProjectSummaryTiles() {
  const { data, isLoading, refetch } = useProjectSummary();
  if (isLoading) return <SummaryTilesSkeleton />;
  if (!data) {
    return (
      <div
        data-testid="summary-error"
        className="space-y-3 rounded-xl border bg-card p-5 text-center"
      >
        <TableEmptyState message="Gagal memuat ringkasan" />
        <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
          Coba lagi
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
      {TILES.map(({ key, label, accent }) => (
        <div
          key={key}
          data-testid={`summary-${key}`}
          className="min-w-0 rounded-xl border bg-card p-4 md:p-5"
        >
          <p className="text-xs font-medium tracking-wide break-words text-muted-foreground uppercase">
            {label}
          </p>
          <p className={cn("mt-1 text-2xl font-semibold tabular-nums", accent)}>{data[key]}</p>
        </div>
      ))}
    </div>
  );
}
