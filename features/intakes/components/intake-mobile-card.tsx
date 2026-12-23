import { Button, StatusLabel } from "@mono/ui";
import { CalendarDays, Eye, Mail } from "lucide-react";
import Link from "next/link";

import { slotDayShort, slotTime } from "@/features/intake/helpers/slots";
import { INTAKE_STATUS_LABEL } from "@/features/intake/schema";
import { formatProjectDay } from "@/features/projects/helpers/format-date";

import { intakeName, LINK_KIND_LABEL } from "../helpers/labels";
import { INTAKE_TONE, type IntakeSummary } from "../schema";

/** Phone card for the Calon project list. */
export function IntakeMobileCard({ intake: i }: { intake: IntakeSummary }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="min-w-0 space-y-2 p-4">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <p className="min-w-0 text-base leading-snug font-semibold break-words">
            {intakeName(i)}
          </p>
          <StatusLabel tone={INTAKE_TONE[i.status]} className="shrink-0">
            {INTAKE_STATUS_LABEL[i.status]}
          </StatusLabel>
        </div>
        <p className="min-w-0 text-sm break-words text-foreground">{i.project_title || "-"}</p>
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <Mail className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 truncate">
            {[i.contact_name, i.contact_email].filter(Boolean).join(" · ") || "-"}
          </span>
        </p>
        {i.meeting_start && (
          <p className="text-sm font-medium text-foreground">
            Jadwal: {slotDayShort(i.meeting_start)} {slotTime(i.meeting_start)} WIB
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 border-t bg-muted/30 px-4 py-2.5">
        <span className="inline-flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarDays className="size-4 shrink-0" aria-hidden />
          <span className="truncate">
            {formatProjectDay(i.submitted_at ?? i.created_at)} · {LINK_KIND_LABEL[i.link_kind]}
          </span>
        </span>
        <Button asChild size="sm" variant="outline" className="min-h-9 shrink-0 bg-card">
          <Link href={`/calon-project/${i.id}`} aria-label={`Lihat detail ${intakeName(i)}`}>
            <Eye />
            Lihat detail
          </Link>
        </Button>
      </div>
    </article>
  );
}
