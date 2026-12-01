"use client";

import { useCan } from "@mono/auth/react";
import { Button } from "@mono/ui";
import { cn } from "@mono/utils";

import { greeting } from "@/features/activity/helpers/greeting";
import { useMarkAllSeen } from "@/features/activity/hooks/use-activity";

import { useHome } from "../hooks/use-home";
import { ActionList, CAPTION } from "./action-list";
import { HomeSkeleton } from "./home-skeleton";
import { InsightStrip, ProjectsOverview } from "./insight-strip";
import { ProjectUpdateCard } from "./project-update-card";

export function HomePage({ userName }: { userName: string }) {
  const { data, isPending } = useHome();
  const markAll = useMarkAllSeen();
  const canApprove = useCan("project.milestone:approve");

  if (isPending || !data) return <HomeSkeleton />;

  const awaiting = canApprove ? data.awaiting : [];
  const anyUnseen = data.projects.some((p) => p.unseen_count > 0);
  const nothingYet = data.projects.every(
    (p) =>
      p.unseen_count === 0 && !p.latest_note && (!p.latest_update || p.latest_update.summary.empty)
  );

  return (
    <div className="space-y-6 md:space-y-8">
      <header className="flex min-w-0 items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold break-words md:text-3xl">
            {greeting()}, {userName}
          </h1>
          <p className="text-muted-foreground">
            {data.insights.active} project berjalan
            {awaiting.length > 0 && (
              <>
                {" · "}
                <span className="font-semibold text-amber-700 dark:text-amber-400">
                  {awaiting.length} perlu tindakan Anda
                </span>
              </>
            )}
          </p>
          {nothingYet && (
            <p className="pt-2">Selamat datang! Perubahan pada project Anda akan muncul di sini.</p>
          )}
        </div>
        {anyUnseen && (
          <Button
            variant="ghost"
            className="shrink-0"
            disabled={markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            Tandai semua dibaca
          </Button>
        )}
      </header>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_20rem] md:gap-x-8 md:gap-y-8">
        {canApprove && (
          <div className="min-w-0 md:col-start-1 md:row-start-1">
            <ActionList items={awaiting} />
          </div>
        )}
        <div
          className={cn(
            "min-w-0 space-y-6 md:col-start-2 md:row-start-1",
            canApprove && "md:row-span-2"
          )}
        >
          <InsightStrip insights={data.insights} />
          <ProjectsOverview projects={data.projects} />
        </div>
        <section
          data-testid="home-updates"
          className={cn(
            "min-w-0 space-y-3 md:col-start-1",
            canApprove ? "md:row-start-2" : "md:row-start-1"
          )}
          aria-labelledby="home-updates"
        >
          <h2 id="home-updates" className={CAPTION}>
            Update terbaru
          </h2>
          <div className="space-y-4">
            {data.projects.map((project) => (
              <ProjectUpdateCard key={project.id} project={project} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
