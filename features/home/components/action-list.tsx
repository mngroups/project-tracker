"use client";

import { useIsMobile } from "@mono/hooks";
import { Button } from "@mono/ui";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import Link from "next/link";

import { relativeTime } from "@/features/activity/helpers/relative-time";
import { formatProjectDate } from "@/features/projects/helpers/format-date";

import type { Home } from "../schema";

export const CAPTION = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

/** Milestones awaiting the approver; each card deep-links to the approval modal. */
export function ActionList({ items }: { items: Home["awaiting"] }) {
  const isMobile = useIsMobile();
  return (
    <section className="space-y-3" aria-labelledby="home-actions">
      <h2 id="home-actions" className={CAPTION}>
        Perlu tindakan Anda
      </h2>
      {items.length === 0 ? (
        <p className="rounded-2xl border bg-card p-5 text-muted-foreground md:p-6">
          Tidak ada yang perlu Anda lakukan
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.milestone_id}
              className="flex min-w-0 flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-5 md:flex-row md:items-center md:p-6 dark:border-amber-500/35 dark:bg-amber-500/10"
            >
              <span className="hidden size-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 md:flex dark:bg-amber-500/20 dark:text-amber-300">
                <ClipboardCheck className="size-6" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">
                  Setujui milestone “{item.milestone_title}”
                </p>
                <p className="text-sm break-words text-muted-foreground">
                  {item.project_name} · diajukan {item.submitted_by_name}{" "}
                  {relativeTime(item.submitted_at)} · tenggat {formatProjectDate(item.due_date)}
                </p>
              </div>
              <Button asChild className="max-md:w-full">
                <Link
                  href={`/projects/${item.project_id}?tab=milestone&modal=approval&target=${item.milestone_id}`}
                >
                  {isMobile ? (
                    "Tinjau sekarang"
                  ) : (
                    <>
                      Tinjau <ArrowRight className="size-4" aria-hidden />
                    </>
                  )}
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
