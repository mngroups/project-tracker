"use client";

import { Button, Skeleton, TableEmptyState } from "@mono/ui";
import { cn } from "@mono/utils";
import { Fragment } from "react";

import { ActivityLine } from "@/features/activity/components/activity-line";
import { dayGroupLabel } from "@/features/activity/helpers/relative-time";
import { useActivities } from "@/features/activity/hooks/use-activity";
import { useViewerId } from "@/features/auth/components/viewer-provider";

const CAPTION = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

function ActivitySkeleton() {
  return (
    <div data-testid="activity-skeleton" className="space-y-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-start gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SinceDivider() {
  return (
    <div role="separator" className="flex items-center gap-3 py-4 text-primary">
      <span className="h-px flex-1 bg-primary/30" />
      <span className="text-sm font-semibold">Sejak kunjungan terakhir Anda</span>
      <span className="h-px flex-1 bg-primary/30" />
    </div>
  );
}

/** Day-grouped feed with a "since your last visit" divider after the last new item. */
export function ActivityTab({ projectId }: { projectId: string }) {
  const viewerId = useViewerId();
  const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useActivities(projectId);
  const items = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section className="max-w-4xl min-w-0 rounded-2xl border bg-card p-5 md:p-6">
      {isLoading ? (
        <ActivitySkeleton />
      ) : items.length === 0 ? (
        <TableEmptyState message="Belum ada aktivitas" />
      ) : (
        <div className="min-w-0">
          {items.map((item, index) => {
            const day = dayGroupLabel(item.created_at);
            const prev = items[index - 1];
            const newDay = !prev || dayGroupLabel(prev.created_at) !== day;
            const divider = !!prev?.is_new && !item.is_new;
            return (
              <Fragment key={item.id}>
                {divider && <SinceDivider />}
                {newDay && <h2 className={cn(CAPTION, "pt-2")}>{day}</h2>}
                <div className="border-b last:border-b-0">
                  <ActivityLine item={item} viewerId={viewerId} />
                </div>
              </Fragment>
            );
          })}
        </div>
      )}
      {hasNextPage && (
        <div className="flex justify-center pt-4">
          <Button
            variant="outline"
            className="min-h-10"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
          >
            Muat lebih banyak
          </Button>
        </div>
      )}
    </section>
  );
}
