import { StatusLabel } from "@mono/ui";

import { PROJECT_KIND_LABEL, type ProjectKind } from "../schema";

/** "Internal" marker for the team's own projects; client projects show nothing. */
export function KindBadge({ kind }: { kind: ProjectKind }) {
  if (kind !== "internal") return null;
  return <StatusLabel tone="info">{PROJECT_KIND_LABEL.internal}</StatusLabel>;
}
