"use client";

import { useCan } from "@mono/auth/react";
import { Button } from "@mono/ui";
import { cn } from "@mono/utils";
import { CheckCheck } from "lucide-react";

import { SectionTitle } from "@/components/section-title";
import { greeting } from "@/features/activity/helpers/greeting";
import { useMarkAllSeen } from "@/features/activity/hooks/use-activity";
import { useViewerId } from "@/features/auth/components/viewer-provider";

import { useHome } from "../hooks/use-home";
import { ActionList } from "./action-list";
import { HomeSkeleton } from "./home-skeleton";
import { InsightStrip, ProjectsOverview } from "./insight-strip";
import { ProjectUpdateCard } from "./project-update-card";
import { WelcomeCard } from "./welcome-card";

export function HomePage({ userName }: { userName: string }) {
  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
  const { data, isPending } = useHome();
  const markAll = useMarkAllSeen();
  const canApprove = useCan("project.milestone:approve");
  const canManage = useCan("project:manage");
  const viewerId = useViewerId();

  if (isPending || !data) return <HomeSkeleton />;

  const awaiting = canApprove ? data.awaiting : [];
  const unseenTotal = data.projects.reduce((sum, p) => sum + p.unseen_count, 0);

  return (
    <div className="space-y-6 md:space-y-8">
      <header className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/15 via-primary/5 to-card p-6 md:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-primary/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 left-1/3 size-48 rounded-full bg-sky-400/15 blur-3xl in-[[style*=--primary]]:hidden"
        />
        <div className="relative flex min-w-0 flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="text-sm font-medium text-primary">{todayLabel}</p>
            <h1 className="text-2xl font-bold tracking-tight break-words md:text-4xl">
              {greeting()}, {userName}
            </h1>
            <p className="text-muted-foreground md:text-lg">
              {data.insights.active} project aktif
              {awaiting.length > 0 ? (
                <>
                  {" · "}
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    {awaiting.length} perlu tindakan Anda
                  </span>
                </>
              ) : (
                unseenTotal > 0 && ` · ${unseenTotal} kabar baru`
              )}
            </p>
          </div>
          {unseenTotal > 0 && (
            <Button
              variant="outline"
              className="shrink-0 bg-card/70 backdrop-blur"
              disabled={markAll.isPending}
              onClick={() => markAll.mutate()}
            >
              <CheckCheck />
              Tandai semua dibaca
            </Button>
          )}
        </div>
      </header>

      {!canManage && <WelcomeCard userId={viewerId} />}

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
          <SectionTitle id="home-updates">Kabar terbaru</SectionTitle>
          {data.projects.length === 0 ? (
            <p className="rounded-2xl border bg-card p-6 text-muted-foreground">
              Belum ada project. Project yang dibagikan kepada Anda akan muncul di sini.
            </p>
          ) : (
            <div className="space-y-4">
              {data.projects.map((project) => (
                <ProjectUpdateCard key={project.id} project={project} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
