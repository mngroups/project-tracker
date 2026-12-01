"use client";

import { useCan } from "@mono/auth/react";
import {
  Avatar,
  AvatarFallback,
  Button,
  PlainButton,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Skeleton,
} from "@mono/ui";
import { cn } from "@mono/utils";
import { Bell, NotebookPen } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { describeActivity } from "@/features/activity/helpers/describe-activity";
import { relativeTime } from "@/features/activity/helpers/relative-time";
import { useMarkAllSeen, useMarkSeen } from "@/features/activity/hooks/use-activity";
import type { ActivityItem } from "@/features/activity/schema";
import { useHome } from "@/features/home/hooks/use-home";

import { projectsMissingNote } from "../helpers/missing-notes";
import { useNotifications } from "../hooks/use-notifications";
import type { NotificationItem } from "../schema";

const MAX_BADGE = 9;

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/** Notifications carry one event: reuse the activity sentence helper. */
function sentenceOf(item: NotificationItem): string {
  return describeActivity({
    ...item,
    type: item.type as ActivityItem["type"],
    actor_id: "",
    is_new: true,
    count: 1,
    children: [],
  });
}

const rowClass =
  "flex w-full min-w-0 cursor-pointer items-start gap-3 px-4 py-3 text-left hover:bg-muted/60";

function NotificationRow({ item, onOpen }: { item: NotificationItem; onOpen: () => void }) {
  const markSeen = useMarkSeen(item.project_id);
  return (
    <PlainButton
      type="button"
      className={rowClass}
      onClick={() => {
        markSeen.mutate();
        onOpen();
      }}
    >
      <Avatar>
        <AvatarFallback>{initials(item.actor_name)}</AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1 space-y-0.5 break-words">
        <span className="block text-sm">
          <span className="font-semibold">{item.actor_name}</span> {sentenceOf(item)}
        </span>
        <span className="block text-xs text-muted-foreground">
          {item.project_name} · {relativeTime(item.created_at)}
        </span>
      </span>
    </PlainButton>
  );
}

/** Header bell: unseen activity from the API plus the Friday note nudge for managers. */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { data, isLoading } = useNotifications();
  const isManager = useCan("project:manage");
  const { data: home } = useHome({ enabled: isManager });
  const markAll = useMarkAllSeen();

  const items = data?.items ?? [];
  const nudges = isManager ? projectsMissingNote(home?.projects ?? []) : [];
  const count = (data?.unseen_count ?? 0) + nudges.length;

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={
            count > 0
              ? `Notifikasi, ${count > MAX_BADGE ? `${MAX_BADGE}+` : count} baru`
              : "Notifikasi"
          }
          className="relative"
        >
          <Bell className="size-5" aria-hidden />
          {count > 0 && (
            <span
              data-testid="notification-badge"
              className={cn(
                "absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center",
                "rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-white"
              )}
            >
              {count > MAX_BADGE ? `${MAX_BADGE}+` : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 max-w-[calc(100vw-2rem)] p-0">
        <div className="max-h-96 divide-y overflow-y-auto">
          {isLoading && (
            <div data-testid="notification-skeleton" className="space-y-3 p-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          )}
          {nudges.map((project) => (
            <PlainButton
              key={project.id}
              type="button"
              className={rowClass}
              onClick={() => go(`/projects/${project.id}`)}
            >
              <Avatar>
                <AvatarFallback>
                  <NotebookPen className="size-4" aria-hidden />
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1 text-sm break-words">
                Belum ada catatan minggu ini untuk {project.name}
              </span>
            </PlainButton>
          ))}
          {items.map((item) => (
            <NotificationRow key={item.id} item={item} onOpen={() => go(item.href)} />
          ))}
          {!isLoading && items.length === 0 && nudges.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              Tidak ada notifikasi baru
            </p>
          )}
        </div>
        {items.length > 0 && (
          <div className="border-t p-2">
            <Button variant="ghost" size="sm" className="w-full" onClick={() => markAll.mutate()}>
              Tandai semua dibaca
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
