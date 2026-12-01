"use client";

import {
  Avatar,
  AvatarFallback,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@mono/ui";
import { formatWitaDateTime } from "@mono/utils";
import { Check } from "lucide-react";
import { useState } from "react";
import { actorLabel, describeActivity, payloadString } from "../helpers/describe-activity";
import { relativeTime } from "../helpers/relative-time";
import type { ActivityItem } from "../schema";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/** One activity row: avatar, "<actor> sentence", optional detail, relative time. */
export function ActivityLine({
  item,
  viewerId,
  defaultOpen = true,
}: {
  item: ActivityItem;
  viewerId?: string | null;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const sentence = describeActivity(item, viewerId);
  const fileName = item.type === "file_uploaded" ? payloadString(item.payload, "file_name") : "";
  const excerpt = item.type === "note_posted" ? payloadString(item.payload, "excerpt") : "";
  const text = fileName ? sentence.slice(0, sentence.length - fileName.length) : sentence;

  return (
    <div className="flex min-w-0 items-start gap-3 py-3">
      <Avatar>
        <AvatarFallback>{initials(item.actor_name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1 space-y-1 break-words">
        <p className="min-w-0 break-words">
          <span className="font-semibold">{actorLabel(item, viewerId)}</span> {text}
          {fileName && <span className="text-primary">{fileName}</span>}
        </p>
        {excerpt && (
          <p className="rounded-md bg-muted/60 px-3 py-2 text-sm break-words">{excerpt}</p>
        )}
        {item.count > 1 && (
          <Collapsible open={open} onOpenChange={setOpen}>
            <CollapsibleTrigger className="cursor-pointer rounded-md border px-3 py-1 text-sm">
              {open ? "Sembunyikan detail" : "Tampilkan detail"}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul className="mt-2 space-y-1 text-sm">
                {item.children.map((child) => (
                  <li key={child.id} className="flex min-w-0 items-start gap-2">
                    <Check className="text-success mt-0.5 size-4 shrink-0" aria-hidden />
                    <span className="min-w-0 break-words">
                      {payloadString(child.payload, "title")}
                    </span>
                  </li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-block text-xs text-muted-foreground">
              {relativeTime(item.created_at)}
            </span>
          </TooltipTrigger>
          <TooltipContent>
            {formatWitaDateTime(item.created_at, "D MMM YYYY, HH:mm")}
          </TooltipContent>
        </Tooltip>
      </div>
      {item.is_new && (
        <span
          role="img"
          aria-label="baru"
          className="mt-2 size-2 shrink-0 rounded-full bg-primary"
        />
      )}
    </div>
  );
}
