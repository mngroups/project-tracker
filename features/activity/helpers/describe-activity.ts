import { formatRupiah } from "@/features/billing/helpers/money";
import { formatProjectDate } from "@/features/projects/helpers/format-date";
import {
  PROJECT_HEALTH_LABEL,
  PROJECT_STATUS_LABEL,
  type ProjectHealth,
  type ProjectStatus,
} from "@/features/projects/schema";

import type { ActivityItem } from "../schema";

/** A payload value as text; anything that is not a string reads as "". */
export function payloadString(payload: Record<string, unknown>, key: string): string {
  const value = payload[key];
  return typeof value === "string" ? value : "";
}
const str = (value: unknown): string => (typeof value === "string" ? value : "");
const quoted = (title: string) => `“${title}”`;

/** "Anda" for the viewer's own rows, else the actor's name. */
export function actorLabel(item: ActivityItem, viewerId: string | null | undefined): string {
  return viewerId && item.actor_id === viewerId ? "Anda" : item.actor_name;
}

/** The sentence WITHOUT the actor, e.g. `menyetujui “Discovery”`. */
export function describeActivity(item: ActivityItem, _viewerId?: string | null): string {
  const p = item.payload;
  switch (item.type) {
    case "task_completed": {
      if (item.count <= 1) return `menyelesaikan ${quoted(str(p.title))}`;
      const milestone = str(p.milestone_title);
      return `menyelesaikan ${item.count} task${milestone ? ` di ${milestone}` : ""}`;
    }
    case "task_reopened":
      return `membuka kembali ${quoted(str(p.title))}`;
    case "milestone_submitted":
      return `mengajukan persetujuan ${quoted(str(p.title))}`;
    case "milestone_approved":
      return `menyetujui ${quoted(str(p.title))}`;
    case "milestone_completed":
      return `menyelesaikan milestone ${quoted(str(p.title))}`;
    case "milestone_reopened":
      return `membuka lagi milestone ${quoted(str(p.title))}`;
    case "milestone_changes_requested":
      return `meminta revisi ${quoted(str(p.title))}`;
    case "milestone_started":
      return `memulai ${quoted(str(p.title))}`;
    case "file_uploaded":
      return `mengunggah ${str(p.file_name)}`;
    case "note_posted":
      return "menulis catatan";
    case "project_status_changed": {
      const to = str(p.to);
      return `mengubah status menjadi ${PROJECT_STATUS_LABEL[to as ProjectStatus] ?? to}`;
    }
    case "project_health_changed": {
      const to = str(p.to);
      return `mengubah kondisi menjadi ${PROJECT_HEALTH_LABEL[to as ProjectHealth] ?? to}`;
    }
    case "target_date_changed":
      return `mengubah target menjadi ${formatProjectDate(str(p.to) || null)}`;
    case "project_created_from_intake":
      return "membuat project dari calon project";
    case "uat_scheduled":
      return `menjadwalkan UAT ${quoted(str(p.title))}`;
    case "uat_scenario_failed":
      return `menandai skenario ${quoted(str(p.title))} gagal`;
    case "uat_completed":
      return p.result === "failed"
        ? `menyelesaikan UAT ${quoted(str(p.title))} dengan temuan`
        : `menyelesaikan UAT ${quoted(str(p.title))}`;
    case "invoice_issued":
      return `menerbitkan invoice ${str(p.number)} senilai ${formatRupiah(Number(p.total))}`;
    case "invoice_voided":
      return `membatalkan invoice ${str(p.number)}`;
    case "invoice_payment_recorded":
      return `mencatat pembayaran ${formatRupiah(Number(p.amount))} untuk invoice ${str(p.number)}`;
  }
}
