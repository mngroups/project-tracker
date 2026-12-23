import { Button, StatusLabel } from "@mono/ui";
import { CalendarDays, Eye } from "lucide-react";
import Link from "next/link";

import { LEAD_SOURCE_LABEL, LEAD_STAGE_LABEL } from "../helpers/labels";
import { LEAD_STAGE_TONE, type LeadSummary } from "../schema";
import { FollowUp } from "./follow-up";

/** Phone card for the Calon client list. */
export function LeadMobileCard({ lead: l }: { lead: LeadSummary }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="min-w-0 space-y-2 p-4">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <p className="min-w-0 text-base leading-snug font-semibold break-words">
            {l.business_name || l.name}
          </p>
          <StatusLabel tone={LEAD_STAGE_TONE[l.stage]} className="shrink-0">
            {LEAD_STAGE_LABEL[l.stage]}
          </StatusLabel>
        </div>
        {l.business_name && <p className="text-sm break-words">{l.name}</p>}
        <p className="text-xs text-muted-foreground">
          {LEAD_SOURCE_LABEL[l.source]} · PIC {l.owner_name || "-"}
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 border-t bg-muted/30 px-4 py-2.5">
        <span className="inline-flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarDays className="size-4 shrink-0" aria-hidden />
          <FollowUp lead={l} />
        </span>
        <Button asChild size="sm" variant="outline" className="min-h-9 shrink-0 bg-card">
          <Link href={`/calon-client/${l.id}`} aria-label={`Lihat detail ${l.name}`}>
            <Eye />
            Lihat detail
          </Link>
        </Button>
      </div>
    </article>
  );
}
