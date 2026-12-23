import { cn } from "@mono/utils";
import { Bot, MessageSquare, Shuffle } from "lucide-react";

import { relativeTime } from "@/features/activity/helpers/relative-time";

import type { LeadActivity } from "../schema";

const ICON = { note: MessageSquare, stage_change: Shuffle, system: Bot } as const;

export function LeadActivityLog({ items }: { items: LeadActivity[] }) {
  if (items.length === 0) {
    return <p className="py-4 text-center text-sm text-muted-foreground">Belum ada riwayat.</p>;
  }
  return (
    <ul className="divide-y">
      {items.map((a) => {
        const Icon = ICON[a.kind];
        return (
          <li
            key={a.id}
            className={cn(
              "flex min-w-0 gap-3 py-3",
              a.kind === "system" && "text-muted-foreground"
            )}
          >
            <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm break-words whitespace-pre-line">{a.body}</p>
              <p className="text-xs text-muted-foreground">
                {a.created_by_name} · {relativeTime(a.created_at)}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
