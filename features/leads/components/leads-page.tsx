"use client";

import { useIsMobile } from "@mono/hooks";
import {
  Button,
  Checkbox,
  DataTable,
  FloatingSelect,
  Form,
  ListSearchInput,
  MobileCardList,
  PageHeader,
  Skeleton,
  StatusLabel,
  TabBar,
  type TableColumn,
  TableEmptyState,
  TableSkeleton,
} from "@mono/ui";
import { Eye, Link2, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ActiveLinksModal } from "@/features/intakes/components/active-links-modal";
import { OrgLinkModal } from "@/features/intakes/components/org-link-modal";
import type { OrgLinkKind } from "@/features/intakes/schema";
import { useDebouncedValue } from "@/features/projects/hooks/use-debounced-value";

import { LEAD_SOURCE_LABEL, LEAD_STAGE_LABEL } from "../helpers/labels";
import { useLeads } from "../hooks/use-leads";
import {
  LEAD_STAGE_TONE,
  LEAD_STAGES,
  type LeadFilters,
  type LeadStage,
  type LeadSummary,
} from "../schema";
import { FollowUp } from "./follow-up";
import { LeadFormModal } from "./lead-form-modal";
import { LeadMobileCard } from "./lead-mobile-card";

const DETAIL_LABEL = "Lihat detail";
const ALL = "all";
type View = "all" | "due";

const STAGE_OPTIONS = [
  { label: "Semua tahap", value: ALL },
  ...LEAD_STAGES.map((value) => ({ label: LEAD_STAGE_LABEL[value], value })),
];

const COLUMNS: TableColumn<LeadSummary>[] = [
  {
    id: "name",
    header: "Nama/bisnis",
    minWidth: 200,
    cell: (l) => (
      <span className="flex min-w-0 flex-col">
        <span className="font-medium break-words">{l.business_name || l.name}</span>
        {l.business_name && <span className="text-xs text-muted-foreground">{l.name}</span>}
      </span>
    ),
  },
  {
    id: "stage",
    header: "Tahap",
    cell: (l) => (
      <StatusLabel tone={LEAD_STAGE_TONE[l.stage]}>{LEAD_STAGE_LABEL[l.stage]}</StatusLabel>
    ),
  },
  { id: "owner", header: "PIC", cell: (l) => l.owner_name || "-" },
  { id: "source", header: "Sumber", cell: (l) => LEAD_SOURCE_LABEL[l.source] },
  {
    id: "follow_up",
    header: "Follow up berikutnya",
    minWidth: 180,
    cell: (l) => <FollowUp lead={l} />,
  },
  {
    id: "actions",
    header: "Aksi",
    horizontalAlign: "right",
    cell: (l) => (
      <Button asChild variant="outline" size="sm" className="min-h-10">
        <Link href={`/calon-client/${l.id}`} aria-label={`${DETAIL_LABEL} ${l.name}`}>
          <Eye />
          {DETAIL_LABEL}
        </Link>
      </Button>
    ),
  },
];

export function LeadsPage() {
  const isMobile = useIsMobile();
  const [view, setView] = useState<View>("all");
  const [stage, setStage] = useState<LeadStage | undefined>();
  const [mine, setMine] = useState(false);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [linksOpen, setLinksOpen] = useState(false);
  const [manage, setManage] = useState<OrgLinkKind | null>(null);
  const q = useDebouncedValue(search.trim(), 300);
  const form = useForm<{ stage: string }>({ defaultValues: { stage: ALL } });

  const filters: LeadFilters = {
    ...(view === "due" && { due: "1" as const }),
    ...(stage && { stage }),
    ...(mine && { owner: "me" as const }),
    ...(q && { q }),
  };
  const { data, isLoading, isError, refetch } = useLeads(filters);
  const items = data ?? [];
  const filtered = Object.keys(filters).length > 0;

  let body: React.ReactNode;
  if (isLoading) {
    body = isMobile ? (
      <div data-testid="leads-skeleton" className="space-y-3">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    ) : (
      <TableSkeleton rows={5} />
    );
  } else if (isError) {
    body = (
      <div className="space-y-3 py-6 text-center">
        <TableEmptyState message="Gagal memuat calon client" />
        <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
          Coba lagi
        </Button>
      </div>
    );
  } else if (items.length === 0) {
    body = (
      <div className="space-y-3 py-8 text-center">
        <TableEmptyState
          message={filtered ? "Tidak ada calon client yang cocok" : "Belum ada calon client"}
        />
        {!filtered && (
          <Button className="min-h-10" onClick={() => setCreateOpen(true)}>
            <Plus />
            Tambah calon client
          </Button>
        )}
      </div>
    );
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(l) => l.id}
        renderCard={(l) => <LeadMobileCard lead={l} />}
      />
    );
  } else {
    body = <DataTable columns={COLUMNS} data={items} freezeRightColCount={1} />;
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Calon client"
        subtitle="Pantau calon client dari kontak pertama sampai jadi project"
        linkComponent={Link}
        actions={[
          {
            label: "Link aktif",
            icon: <Link2 className="size-4" />,
            variant: "secondary",
            onClick: () => setLinksOpen(true),
            testId: "lead-active-links",
          },
          {
            label: "Tambah calon client",
            icon: <Plus className="size-4" />,
            onClick: () => setCreateOpen(true),
            testId: "lead-create",
          },
        ]}
      />
      <TabBar
        items={[
          { key: "all", label: "Semua" },
          { key: "due", label: "Perlu follow up" },
        ]}
        active={view}
        onChange={setView}
        bleed
        aria-label="Tampilan calon client"
      />
      <Form {...form}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] md:items-center md:gap-4">
          <div className="col-span-2 md:col-span-1">
            <ListSearchInput
              value={search}
              onChange={setSearch}
              label="Cari nama, bisnis, kontak"
            />
          </div>
          <FloatingSelect
            control={form.control}
            name="stage"
            label="Tahap"
            options={STAGE_OPTIONS}
            onOptionSelect={({ value }) =>
              setStage(value === ALL ? undefined : (value as LeadStage))
            }
          />
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
            <Checkbox
              checked={mine}
              onCheckedChange={(c) => setMine(c === true)}
              className="size-5"
            />
            Hanya milik saya
          </label>
        </div>
      </Form>
      {body}
      <ActiveLinksModal
        open={linksOpen}
        onClose={() => setLinksOpen(false)}
        onManage={(kind) => {
          setLinksOpen(false);
          setManage(kind);
        }}
      />
      {manage && <OrgLinkModal kind={manage} open onClose={() => setManage(null)} />}
      <LeadFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
