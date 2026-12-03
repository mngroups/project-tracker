"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  PlainButton,
  Skeleton,
} from "@mono/ui";
import { cn, getErrorMessage } from "@mono/utils";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Building2, Check, ChevronsUpDown } from "lucide-react";
import Image from "next/image";
import { type ReactNode, useEffect, useState } from "react";
import { listOrgsAction, switchOrgAction } from "@/features/auth/actions/org.actions";
import type { Org } from "@/features/auth/schema";
import { toast } from "@/lib/toast";

export const ORGS_KEY = ["orgs"] as const;

/**
 * The shell's brand: the active org (with the app name beneath), and a menu to
 * switch org when the user has more than one. Lives in the AppShell `brand` slot,
 * so desktop sidebar and mobile top bar share it.
 */
export function OrgSwitcher({ org, orgCount }: { org: Org | null; orgCount: number }) {
  // The full logo above already names the app: show only the org, as a chip.
  if (!org) return null;

  const label = (
    <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
      <Building2 aria-hidden className="size-3.5 shrink-0" />
      <span className="truncate">{org.name}</span>
    </span>
  );
  if (orgCount <= 1) return label;
  return <OrgMenu active={org} label={label} />;
}

/** The full Project Tracker logo at the top of the sidebar. */
export function AppLogo({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/logo.png"
      alt="Project Tracker"
      width={1200}
      height={323}
      priority
      className={cn("h-auto w-full max-w-[184px] object-contain", className)}
    />
  );
}

/** The compact Project Tracker mark (collapsed sidebar, nested panels). */
export function AppMark({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/mark.png"
      alt=""
      width={32}
      height={32}
      className={cn("size-8 shrink-0 object-contain", className)}
      priority
    />
  );
}

function OrgMenu({ active, label }: { active: Org; label: ReactNode }) {
  const [open, setOpen] = useState(false);
  // Loaded on open only; staleTime 0 so membership changes show on the next open.
  const orgs = useQuery({
    queryKey: ORGS_KEY,
    queryFn: () => listOrgsAction(),
    enabled: open,
    staleTime: 0,
  });

  useEffect(() => {
    if (orgs.error) toast.error(getErrorMessage(orgs.error));
  }, [orgs.error]);

  const switchOrg = useMutation({
    // Pass only the id: a Server Action serializes every argument, and React Query
    // would add its (non-serializable) mutation context as a second one.
    mutationFn: (orgId: string) => switchOrgAction(orgId),
    onSuccess: (result) => {
      // A full reload drops every cached query of the previous org and resolves
      // the landing route from the new org's permissions.
      if (result.ok) window.location.assign("/");
      else toast.error(result.message);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <PlainButton
          type="button"
          disabled={switchOrg.isPending}
          className="flex w-full min-w-0 items-center gap-1 rounded-full text-left"
        >
          {label}
          <ChevronsUpDown aria-hidden className="ml-auto size-4 shrink-0 opacity-60" />
        </PlainButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-56">
        {orgs.isPending
          ? [0, 1].map((row) => (
              <Skeleton key={row} data-testid="org-switcher-skeleton" className="m-1 h-7" />
            ))
          : orgs.data?.map((item) => {
              const isActive = item.id === active.id;
              return (
                <DropdownMenuItem
                  key={item.id}
                  aria-current={isActive ? "true" : undefined}
                  onSelect={() => {
                    if (!isActive) switchOrg.mutate(item.id);
                  }}
                >
                  <Check aria-hidden className={cn("size-4", !isActive && "invisible")} />
                  <span className="truncate">{item.name}</span>
                </DropdownMenuItem>
              );
            })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
