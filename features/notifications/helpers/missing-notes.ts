import { toWita } from "@mono/utils";

type NudgeProject = {
  id: string;
  name: string;
  status: string;
  latest_note: { created_at: string } | null;
};

const FRIDAY = 5;

export function isFridayWita(now: Date = new Date()): boolean {
  return toWita(now).day() === FRIDAY;
}

/** On Fridays (WITA): in-progress projects whose latest note predates this week's Monday. */
export function projectsMissingNote<T extends NudgeProject>(
  projects: readonly T[],
  now: Date = new Date()
): T[] {
  if (!isFridayWita(now)) return [];
  const weekStart = toWita(now)
    .startOf("day")
    .subtract(FRIDAY - 1, "day");
  return projects.filter(
    (project) =>
      project.status === "in_progress" &&
      (!project.latest_note || toWita(project.latest_note.created_at).isBefore(weekStart))
  );
}
