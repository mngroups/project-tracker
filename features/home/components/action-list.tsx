"use client";

import { Button } from "@mono/ui";
import { ArrowRight, CheckCircle2, ClipboardCheck, Video } from "lucide-react";
import Link from "next/link";

import { SectionTitle } from "@/components/section-title";
import { relativeTime } from "@/features/activity/helpers/relative-time";
import { formatProjectDate } from "@/features/projects/helpers/format-date";
import { formatUatWhen } from "@/features/uat/helpers/schedule";
import { EXTERNAL_LINK, safeHttpUrl } from "@/lib/safe-url";

import type { Home } from "../schema";

/** Milestones awaiting the approver; each card deep-links to the approval modal. */
export function ActionList({ items }: { items: Home["awaiting"] }) {
  return (
    <section className="space-y-3" aria-labelledby="home-actions">
      <SectionTitle id="home-actions">Perlu tindakan Anda</SectionTitle>
      {items.length === 0 ? (
        <p className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-emerald-900 md:p-6 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          <CheckCircle2 className="size-5 shrink-0" aria-hidden />
          Tidak ada yang perlu Anda lakukan saat ini
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.milestone_id}
              className="relative flex min-w-0 flex-col gap-4 overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-amber-50/60 to-card p-5 shadow-sm md:flex-row md:items-center md:p-6 dark:border-amber-500/35 dark:from-amber-500/15 dark:via-amber-500/5 dark:to-card"
            >
              <span className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-700 ring-4 ring-amber-400/10 md:flex dark:text-amber-300">
                <ClipboardCheck className="size-6" aria-hidden />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-lg font-semibold text-balance break-words">
                  {item.uat
                    ? `UAT ${item.milestone_title} · ${formatUatWhen(item.uat.starts_at)}`
                    : `Setujui milestone “${item.milestone_title}”`}
                </p>
                <p className="text-sm break-words text-muted-foreground">
                  {item.project_name} · diajukan {item.submitted_by_name}{" "}
                  {relativeTime(item.submitted_at)}
                </p>
                {item.due_date && (
                  <p className="inline-flex rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
                    Tenggat {formatProjectDate(item.due_date)}
                  </p>
                )}
              </div>
              {safeHttpUrl(item.uat?.meeting_url) && (
                <Button asChild size="lg" variant="outline" className="max-md:w-full">
                  <a href={safeHttpUrl(item.uat?.meeting_url) ?? ""} {...EXTERNAL_LINK}>
                    <Video className="size-4" aria-hidden />
                    Gabung meeting
                  </a>
                </Button>
              )}
              <Button asChild size="lg" className="shadow-sm max-md:w-full">
                <Link
                  href={`/projects/${item.project_id}?tab=milestone&modal=approval&target=${item.milestone_id}`}
                  aria-label={`Tinjau ${item.milestone_title}`}
                >
                  <span className="max-md:hidden">Tinjau</span>
                  <span className="md:hidden">Tinjau sekarang</span>
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
