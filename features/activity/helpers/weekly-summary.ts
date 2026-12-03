import type { WeeklyUpdateItem } from "../schema";

type Summary = WeeklyUpdateItem["summary"];

const MILESTONE_VERB: Record<string, string> = {
  milestone_started: "dimulai",
  milestone_submitted: "diajukan",
  milestone_approved: "disetujui",
  milestone_changes_requested: "perlu revisi",
};

export const NO_CHANGES = "Tidak ada perubahan pada pekan ini";

/** One sentence for an automatic weekly summary, e.g. "2 task selesai. Milestone “X” disetujui." */
export function summarySentence(summary: Summary): string {
  if (summary.empty) return NO_CHANGES;
  const parts: string[] = [];
  if (summary.tasks_done > 0) parts.push(`${summary.tasks_done} task selesai.`);
  for (const m of summary.milestones) {
    const verb = MILESTONE_VERB[m.type];
    if (verb) parts.push(`Milestone “${m.title}” ${verb}.`);
  }
  return parts.length > 0 ? parts.join(" ") : NO_CHANGES;
}

/** Short chips under a summary, only for counts above zero. */
export function summaryChips(summary: Summary): string[] {
  const submitted = summary.milestones.filter((m) => m.type === "milestone_submitted").length;
  return [
    summary.tasks_done > 0 && `${summary.tasks_done} task selesai`,
    summary.files_added > 0 && `${summary.files_added} file baru`,
    submitted > 0 && `${submitted} milestone diajukan`,
  ].filter((c): c is string => !!c);
}
