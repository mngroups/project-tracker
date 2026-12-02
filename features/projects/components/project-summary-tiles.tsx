"use client";

import { Button, TableEmptyState } from "@mono/ui";
import { cn } from "@mono/utils";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  type LucideIcon,
  Trophy,
} from "lucide-react";

import { useProjectSummary } from "../hooks/use-projects";
import { PROJECT_HEALTH_LABEL, PROJECT_STATUS_LABEL, type ProjectSummary } from "../schema";
import { SummaryTilesSkeleton } from "./project-list-skeleton";

type Tile = { key: keyof ProjectSummary; label: string; icon: LucideIcon; tone: string };

const TILES: Tile[] = [
  { key: "total", label: "Total", icon: FolderKanban, tone: "bg-primary/10 text-primary" },
  {
    key: "on_track",
    label: PROJECT_HEALTH_LABEL.on_track,
    icon: CheckCircle2,
    tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  },
  {
    key: "at_risk",
    label: PROJECT_HEALTH_LABEL.at_risk,
    icon: AlertTriangle,
    tone: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  },
  {
    key: "off_track",
    label: PROJECT_HEALTH_LABEL.off_track,
    icon: AlertOctagon,
    tone: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
  },
  {
    key: "completed",
    label: PROJECT_STATUS_LABEL.completed,
    icon: Trophy,
    tone: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  },
  {
    key: "awaiting_approval",
    label: "Menunggu persetujuan",
    icon: ClipboardCheck,
    tone: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  },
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
    <div className="grid grid-cols-3 gap-2 md:gap-4 xl:grid-cols-6">
      {TILES.map(({ key, label, icon: Icon, tone }) => (
        <div
          key={key}
          data-testid={`summary-${key}`}
          className="min-w-0 rounded-2xl border bg-card p-3 shadow-xs md:p-5"
        >
          <span
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-lg md:size-9 md:rounded-xl",
              tone
            )}
          >
            <Icon className="size-4 md:size-5" aria-hidden />
          </span>
          <p className="mt-2 text-xl font-bold tabular-nums md:mt-3 md:text-2xl">{data[key]}</p>
          <p className="text-xs leading-tight break-words text-muted-foreground md:text-sm">
            {label}
          </p>
        </div>
      ))}
    </div>
  );
}
