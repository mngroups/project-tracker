import { StatusLabel } from "@mono/ui";

import { formatProjectDate } from "@/features/projects/helpers/format-date";

import type { LeadSummary } from "../schema";

/** The next follow-up date; a red "Terlambat" badge when it is due. */
export function FollowUp({ lead }: { lead: Pick<LeadSummary, "next_follow_up_on" | "due"> }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="truncate">{formatProjectDate(lead.next_follow_up_on)}</span>
      {lead.due && <StatusLabel tone="danger">Terlambat</StatusLabel>}
    </span>
  );
}
