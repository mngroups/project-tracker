"use client";

import { useIsMobile } from "@mono/hooks";
import {
  Button,
  DataTable,
  MobileCardList,
  PageHeader,
  Skeleton,
  StatusLabel,
  TabBar,
  type TableColumn,
  TableEmptyState,
  TableSkeleton,
} from "@mono/ui";
import { Eye, Globe, Link2, UserPlus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { slotDayShort, slotTime } from "@/features/intake/helpers/slots";
import {
  INTAKE_STATUS_LABEL,
  type IntakeStatus,
  intakeStatusSchema,
} from "@/features/intake/schema";
import { formatProjectDay } from "@/features/projects/helpers/format-date";

import { intakeName, LINK_KIND_LABEL, servicesLabel } from "../helpers/labels";
import { useIntakes } from "../hooks/use-intakes";
import { INTAKE_TABS, INTAKE_TONE, type IntakeSummary } from "../schema";
import { IntakeMobileCard } from "./intake-mobile-card";
import { InviteLinkModal } from "./invite-link-modal";
import { OrgLinkModal } from "./org-link-modal";

const DETAIL_LABEL = "Lihat detail";

const EMPTY_COPY: Record<IntakeStatus, string> = {
  submitted: "Belum ada calon project yang diajukan",
  draft: "Belum ada draf dari link undangan",
  approved: "Belum ada calon project yang disetujui",
  rejected: "Belum ada calon project yang ditolak",
};

function useStatusTab(): [IntakeStatus, (next: IntakeStatus) => void] {
  const parsed = intakeStatusSchema.safeParse(useSearchParams().get("status"));
  const set = (next: IntakeStatus) => {
    const params = new URLSearchParams(window.location.search);
    params.set("status", next);
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
  };
  return [parsed.success ? parsed.data : "submitted", set];
}

export function IntakesPage() {
  const isMobile = useIsMobile();
  const [status, setStatus] = useStatusTab();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [publicOpen, setPublicOpen] = useState(false);
  const [websiteOpen, setWebsiteOpen] = useState(false);
  const { data, isLoading, isError, refetch } = useIntakes(status);
  const items = data?.items ?? [];
  const counts = data?.counts;

  const columns: TableColumn<IntakeSummary>[] = [
    {
      id: "company",
      header: "Perusahaan",
      minWidth: 180,
      cell: (i) => <span className="min-w-0 font-medium break-words">{intakeName(i)}</span>,
    },
    { id: "project", header: "Project", minWidth: 200, cell: (i) => i.project_title || "-" },
    {
      id: "contact",
      header: "Kontak",
      minWidth: 200,
      cell: (i) => (
        <span className="flex min-w-0 flex-col">
          <span>{i.contact_name || "-"}</span>
          <span className="text-xs break-all text-muted-foreground">{i.contact_email}</span>
        </span>
      ),
    },
    { id: "services", header: "Layanan", cell: (i) => servicesLabel(i.services) },
    {
      id: "date",
      header: "Masuk",
      cell: (i) => (
        <span className="flex flex-col">
          <span>{formatProjectDay(i.submitted_at ?? i.created_at)}</span>
          <span className="text-xs text-muted-foreground">{LINK_KIND_LABEL[i.link_kind]}</span>
        </span>
      ),
    },
    ...(items.some((i) => i.meeting_start)
      ? [
          {
            id: "meeting",
            header: "Jadwal",
            cell: (i: IntakeSummary) =>
              i.meeting_start ? (
                <span className="flex flex-col">
                  <span>{slotDayShort(i.meeting_start)}</span>
                  <span className="text-xs text-muted-foreground">
                    {slotTime(i.meeting_start)} WIB
                  </span>
                </span>
              ) : (
                "-"
              ),
          },
        ]
      : []),
    {
      id: "status",
      header: "Status",
      cell: (i) => (
        <StatusLabel tone={INTAKE_TONE[i.status]}>{INTAKE_STATUS_LABEL[i.status]}</StatusLabel>
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      horizontalAlign: "right",
      cell: (i) => (
        <Button asChild variant="outline" size="sm" className="min-h-10">
          <Link href={`/calon-project/${i.id}`} aria-label={`${DETAIL_LABEL} ${intakeName(i)}`}>
            <Eye />
            {DETAIL_LABEL}
          </Link>
        </Button>
      ),
    },
  ];

  const actions = [
    {
      label: "Link publik",
      icon: <Link2 className="size-4" />,
      variant: "secondary" as const,
      onClick: () => setPublicOpen(true),
      testId: "intake-public-link",
    },
    {
      label: "Link website",
      icon: <Globe className="size-4" />,
      variant: "secondary" as const,
      onClick: () => setWebsiteOpen(true),
      testId: "intake-website-link",
    },
    {
      label: "Buat link undangan",
      icon: <UserPlus className="size-4" />,
      onClick: () => setInviteOpen(true),
      testId: "intake-invite-link",
    },
  ];

  let body: React.ReactNode;
  if (isLoading) {
    body = isMobile ? (
      <div data-testid="intakes-skeleton" className="space-y-3">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    ) : (
      <TableSkeleton rows={5} />
    );
  } else if (isError) {
    body = (
      <div className="space-y-3 py-6 text-center">
        <TableEmptyState message="Gagal memuat calon project" />
        <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
          Coba lagi
        </Button>
      </div>
    );
  } else if (items.length === 0) {
    body = (
      <div className="space-y-3 py-8 text-center">
        <TableEmptyState message={EMPTY_COPY[status]} />
        <p className="text-sm text-muted-foreground">
          Bagikan link publik atau buat link undangan.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" className="min-h-10" onClick={() => setPublicOpen(true)}>
            <Link2 />
            Link publik
          </Button>
          <Button className="min-h-10" onClick={() => setInviteOpen(true)}>
            <UserPlus />
            Buat link undangan
          </Button>
        </div>
      </div>
    );
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(i) => i.id}
        renderCard={(i) => <IntakeMobileCard intake={i} />}
      />
    );
  } else {
    body = <DataTable columns={columns} data={items} freezeRightColCount={1} />;
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Calon project"
        subtitle="Tinjau kebutuhan dari calon klien sebelum menjadi project"
        linkComponent={Link}
        // Phones collapse header actions to bare icons; two of them would be ambiguous.
        actions={isMobile ? [] : actions}
      />
      {isMobile && (
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => setPublicOpen(true)}
            data-testid="intake-public-link"
          >
            <Link2 />
            Link publik
          </Button>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => setWebsiteOpen(true)}
            data-testid="intake-website-link"
          >
            <Globe />
            Link website
          </Button>
          <Button
            className="col-span-2 min-h-11"
            onClick={() => setInviteOpen(true)}
            data-testid="intake-invite-link"
          >
            <UserPlus />
            Buat link undangan
          </Button>
        </div>
      )}
      <TabBar
        items={INTAKE_TABS.map((key) => ({
          key,
          label: counts ? `${INTAKE_STATUS_LABEL[key]} · ${counts[key]}` : INTAKE_STATUS_LABEL[key],
        }))}
        active={status}
        onChange={setStatus}
        bleed
        aria-label="Status calon project"
      />
      {body}
      <InviteLinkModal open={inviteOpen} onClose={() => setInviteOpen(false)} />
      <OrgLinkModal kind="public" open={publicOpen} onClose={() => setPublicOpen(false)} />
      <OrgLinkModal kind="website" open={websiteOpen} onClose={() => setWebsiteOpen(false)} />
    </div>
  );
}
