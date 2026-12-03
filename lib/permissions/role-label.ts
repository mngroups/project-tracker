import { isGranted } from "@mono/auth";

/**
 * Display label of a user's role, from permissions; first match wins.
 * Mirrors the API's `roleLabelOf` (`project:all` grants everything).
 */
export function roleLabelOf(permissions: readonly string[]): string {
  const granted = new Set(permissions);
  if (isGranted(granted, "project:manage")) return "Project Manager";
  if (isGranted(granted, "project.internal:view")) return "Tim";
  if (isGranted(granted, "project.intake:manage")) return "Marketing";
  if (isGranted(granted, "project.milestone:approve")) return "Klien";
  return "Anggota";
}
