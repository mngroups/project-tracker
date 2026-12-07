"use client";

import { TabBar } from "@mono/ui";
import { useSearchParams } from "next/navigation";

export const PROJECT_TABS = ["ringkasan", "aktivitas", "milestone", "file", "pembayaran"] as const;
export type ProjectTab = (typeof PROJECT_TABS)[number];

const TAB_ITEMS = [
  { key: "ringkasan", label: "Ringkasan" },
  { key: "aktivitas", label: "Aktivitas" },
  { key: "milestone", label: "Milestone" },
  { key: "file", label: "File" },
  { key: "pembayaran", label: "Pembayaran" },
] as const satisfies readonly { key: ProjectTab; label: string }[];

/** `TabBar` renders `label` as children, so a node with the unseen badge works at runtime. */
const withBadge = (count: number, showBilling: boolean) =>
  TAB_ITEMS.filter((item) => showBilling || item.key !== "pembayaran").map((item) =>
    item.key === "aktivitas" && count > 0
      ? {
          key: item.key,
          label: (
            <span className="inline-flex items-center gap-2">
              Aktivitas
              <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                {count}
              </span>
            </span>
          ) as unknown as string,
        }
      : item
  );

const isTab = (value: string | null): value is ProjectTab =>
  PROJECT_TABS.includes(value as ProjectTab);

/** Active tab from `?tab=`; a missing or unknown value falls back to `ringkasan`. */
export function useProjectTab(): [ProjectTab, (tab: ProjectTab) => void] {
  const raw = useSearchParams().get("tab");
  const tab = isTab(raw) ? raw : "ringkasan";
  const set = (next: ProjectTab) => {
    // Keeps unrelated params (`modal`, `target`, ...).
    const params = new URLSearchParams(window.location.search);
    params.set("tab", next);
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
  };
  return [tab, set];
}

export function ProjectTabs({
  value,
  onChange,
  unseenCount = 0,
  showBilling = false,
}: {
  value: ProjectTab;
  onChange: (tab: ProjectTab) => void;
  /** Unseen activity shown as a badge on the Aktivitas tab. */
  unseenCount?: number;
  /** Pembayaran is listed only for the billing team or once the project has billing. */
  showBilling?: boolean;
}) {
  // TabBar, not Tabs: the page swaps its own content, so only the tab strip is rendered.
  return (
    <TabBar
      items={withBadge(unseenCount, showBilling)}
      active={value}
      onChange={onChange}
      bleed
      // Phones: the tabs share the width instead of scrolling "File" out of view.
      className="max-md:[&_[role=tab]]:flex-1 max-md:[&_[role=tab]]:px-1 max-md:[&_[role=tab]]:text-[13px]"
      aria-label="Bagian project"
    />
  );
}
