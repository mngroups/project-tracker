import { StatusLabel } from "@mono/ui";
import { cn } from "@mono/utils";
import { Bot, MessageSquare, Shuffle } from "lucide-react";

import { relativeTime } from "@/features/activity/helpers/relative-time";

import { LEAD_STAGE_LABEL } from "../helpers/labels";
import { LEAD_STAGE_TONE, type LeadActivity } from "../schema";

const ICON = { note: MessageSquare, stage_change: Shuffle, system: Bot } as const;

export function LeadActivityLog({
  items,
  showStage = false,
}: {
  items: LeadActivity[];
  /** Tag each entry with the stage it was written in (the "Semua tahap" view). */
  showStage?: boolean;
}) {
  if (items.length === 0) {
    return <p className="py-4 text-center text-sm text-muted-foreground">Belum ada riwayat.</p>;
  }
  return (
    <ol className="relative space-y-4 before:absolute before:top-4 before:bottom-4 before:left-4 before:w-px before:bg-border">
      {items.map((a) => {
        const Icon = ICON[a.kind];
        const note = a.kind === "note";
        return (
          <li key={a.id} className="relative flex min-w-0 gap-3">
            <span
              className={cn(
                "z-10 flex size-8 shrink-0 items-center justify-center rounded-full border bg-card",
                note ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 space-y-1 pt-1">
              {showStage && a.stage && (
                <StatusLabel tone={LEAD_STAGE_TONE[a.stage]}>
                  {LEAD_STAGE_LABEL[a.stage]}
                </StatusLabel>
              )}
              <p
                className={cn(
                  "text-sm break-words whitespace-pre-line",
                  note ? "rounded-xl bg-muted/60 px-3 py-2" : "text-muted-foreground"
                )}
              >
                {a.body}
              </p>
              <p className="text-xs text-muted-foreground">
                {a.created_by_name} · {relativeTime(a.created_at)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
