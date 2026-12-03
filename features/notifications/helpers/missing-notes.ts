import dayjs from "@mono/utils/dayjs";

import { weekStartLocal } from "@/lib/datetime";

type NudgeProject = {
  id: string;
  name: string;
  status: string;
  latest_note: { created_at: string } | null;
};

const FRIDAY = 5;

export function isFridayLocal(now: Date = new Date()): boolean {
  return dayjs(now).day() === FRIDAY;
}

/** On Fridays (viewer-local): in-progress projects whose latest note predates this week's Monday. */
export function projectsMissingNote<T extends NudgeProject>(
  projects: readonly T[],
  now: Date = new Date()
): T[] {
  if (!isFridayLocal(now)) return [];
  const weekStart = weekStartLocal(now);
  return projects.filter(
    (project) =>
      project.status === "in_progress" &&
      (!project.latest_note || new Date(project.latest_note.created_at) < weekStart)
  );
}
