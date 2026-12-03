"use client";

import { Button, PlainButton, Popover, PopoverContent, PopoverTrigger, Skeleton } from "@mono/ui";
import { cn } from "@mono/utils";
import { Bell, CalendarClock, ClipboardCheck, Inbox, NotebookPen } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { NameAvatar } from "@/components/name-avatar";
import { CAPTION } from "@/components/section-title";
import { describeActivity } from "@/features/activity/helpers/describe-activity";
import { relativeTime } from "@/features/activity/helpers/relative-time";
import { useMarkAllSeen, useMarkSeen } from "@/features/activity/hooks/use-activity";
import type { ActivityItem } from "@/features/activity/schema";
import { formatShortDate } from "@/features/projects/helpers/format-date";
import { formatUatWhen } from "@/features/uat/helpers/schedule";
import { EXTERNAL_LINK, safeHttpUrl } from "@/lib/safe-url";
import { useHydrated } from "@/lib/use-hydrated";

import { useNotificationFeed } from "../hooks/use-notification-feed";
import type { NotificationItem } from "../schema";

export const MAX_BADGE = 9;
export const badgeText = (count: number) => (count > MAX_BADGE ? `${MAX_BADGE}+` : String(count));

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
      <NameAvatar name={item.actor_name} size="sm" />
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

const EMPTY_FEED = { items: [], awaiting: [], uatUpcoming: [], intakes: [], nudges: [] };

/**
 * The notification list: decisions awaiting the viewer, the Friday note nudge for managers
 * and unseen activity. Shared by the desktop bell popover and the mobile Notifikasi page.
 */
export function NotificationPanel({
  onNavigate,
  className,
}: {
  /** Called before following a link, e.g. to close the popover. */
  onNavigate?: () => void;
  className?: string;
}) {
  const router = useRouter();
  const feed = useNotificationFeed();
  // The shell's bell shares this query and hydrates first: until this panel has hydrated,
  // show the server's skeleton, or a feed that already arrived would not match the HTML.
  const hydrated = useHydrated();
  const { items, awaiting, uatUpcoming, intakes, nudges, isLoading } = hydrated
    ? feed
    : { ...EMPTY_FEED, isLoading: true };
  const markAll = useMarkAllSeen();

  const go = (href: string) => {
    onNavigate?.();
    router.push(href);
  };

  return (
    <div className={className}>
      <div className="divide-y">
        {isLoading && (
          <div data-testid="notification-skeleton" className="space-y-3 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}
        {uatUpcoming.length > 0 && (
          <div className="bg-amber-50/70 dark:bg-amber-500/10" data-testid="uat-upcoming">
            <p className={cn(CAPTION, "px-4 pt-3")}>UAT mendatang</p>
            {uatUpcoming.map((u) => (
              <div key={u.session_id} className="flex min-w-0 items-start">
                <PlainButton
                  type="button"
                  className={cn(rowClass, "flex-1")}
                  onClick={() => go(u.href)}
                >
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-400/25 text-amber-700 dark:text-amber-300">
                    <CalendarClock className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1 space-y-0.5 break-words">
                    <span className="block text-sm">
                      {u.soon ? "UAT dimulai 1 jam lagi" : "UAT"}{" "}
                      <span className="font-semibold">“{u.milestone_title}”</span>
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {u.project_name} · {formatUatWhen(u.starts_at)}
                    </span>
                  </span>
                </PlainButton>
                {safeHttpUrl(u.meeting_url) && (
                  <Button asChild variant="outline" size="sm" className="mt-3 mr-4 shrink-0">
                    <a href={safeHttpUrl(u.meeting_url) ?? ""} {...EXTERNAL_LINK}>
                      Gabung meeting
                    </a>
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
        {awaiting.length > 0 && (
          <div className="bg-amber-50/70 dark:bg-amber-500/10">
            <p className={cn(CAPTION, "px-4 pt-3")}>Perlu tindakan Anda</p>
            {awaiting.map((a) => (
              <PlainButton
                key={a.milestone_id}
                type="button"
                className={rowClass}
                onClick={() => go(a.href)}
              >
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-400/25 text-amber-700 dark:text-amber-300">
                  <ClipboardCheck className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 space-y-0.5 break-words">
                  <span className="block text-sm">
                    Setujui milestone <span className="font-semibold">“{a.milestone_title}”</span>
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {a.project_name}
                    {a.due_date && ` · tenggat ${formatShortDate(a.due_date)}`}
                  </span>
                </span>
              </PlainButton>
            ))}
          </div>
        )}
        {intakes.length > 0 && (
          <div className="bg-sky-50/70 dark:bg-sky-500/10" data-testid="intakes-pending">
            <p className={cn(CAPTION, "px-4 pt-3")}>Calon project baru</p>
            {intakes.map((intake) => (
              <PlainButton
                key={intake.id}
                type="button"
                className={rowClass}
                onClick={() => go(intake.href)}
              >
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-sky-400/25 text-sky-700 dark:text-sky-300">
                  <Inbox className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 space-y-0.5 break-words">
                  <span className="block text-sm">
                    <span className="font-semibold">{intake.company_name}</span>
                    {intake.project_title && ` · ${intake.project_title}`}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Diajukan {relativeTime(intake.submitted_at)}
                  </span>
                </span>
              </PlainButton>
            ))}
          </div>
        )}
        {nudges.map((project) => (
          <PlainButton
            key={project.id}
            type="button"
            className={rowClass}
            onClick={() => go(`/projects/${project.id}`)}
          >
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
              <NotebookPen className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1 text-sm break-words">
              Belum ada catatan minggu ini untuk {project.name}
            </span>
          </PlainButton>
        ))}
        {items.map((item) => (
          <NotificationRow key={item.id} item={item} onOpen={() => go(item.href)} />
        ))}
        {!isLoading &&
          items.length === 0 &&
          nudges.length === 0 &&
          awaiting.length === 0 &&
          uatUpcoming.length === 0 &&
          intakes.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              Semua sudah terbaca. Kabar baru akan muncul di sini.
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
    </div>
  );
}

/** Desktop header bell with the unread badge; mobile uses the Notifikasi tab instead. */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { count } = useNotificationFeed();

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={count > 0 ? `Notifikasi, ${badgeText(count)} baru` : "Notifikasi"}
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
              {badgeText(count)}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 max-w-[calc(100vw-2rem)] overflow-hidden p-0">
        <p className="border-b px-4 py-3 font-semibold">Notifikasi</p>
        <NotificationPanel
          onNavigate={() => setOpen(false)}
          className="max-h-[28rem] overflow-y-auto"
        />
      </PopoverContent>
    </Popover>
  );
}
