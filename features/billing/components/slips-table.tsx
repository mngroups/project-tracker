"use client";

import { useIsMobile } from "@mono/hooks";
import { useModalParam } from "@mono/hooks/next";
import {
  Button,
  DataTable,
  FloatingSelect,
  Form,
  MobileCardList,
  PageHeader,
  Skeleton,
  StatusLabel,
  TabBar,
  type TableColumn,
  TableEmptyState,
  TableSkeleton,
} from "@mono/ui";
import { Eye } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { formatProjectDate } from "@/features/projects/helpers/format-date";
import { localToday } from "@/lib/datetime";

import { formatRupiah } from "../helpers/money";
import { useSlips } from "../hooks/use-billing";
import type { SlipParams, SlipRow } from "../schema";
import { INVOICE_MODAL, InvoiceModal } from "./invoice-modal";
import { SlipAction } from "./slip-action";

/** The API's page size. */
const PAGE_SIZE = 50;
const ANY_MONTH = "all";
/** How far back the month filter reaches. */
const MONTHS_BACK = 36;

/** This month and the ones before it as `YYYY-MM`, newest first. */
function recentMonths(today: string): string[] {
  const [year, month] = today.split("-").map(Number);
  return Array.from({ length: MONTHS_BACK }, (_, i) =>
    new Date(Date.UTC(year, month - 1 - i, 1)).toISOString().slice(0, 7)
  );
}

/** `2026-10` → "Okt 2026". */
const monthLabel = (month: string) => formatProjectDate(`${month}-01`).replace(/^1 /, "");

const monthOptions = (months: string[]) => [
  { label: "Semua bulan", value: ANY_MONTH },
  ...months.map((value) => ({ label: monthLabel(value), value })),
];

const picked = (value: string) => (value === ANY_MONTH ? undefined : value);

const SOURCE_LABEL: Record<SlipRow["source"], string> = { manual: "Manual", midtrans: "Midtrans" };

const Received = ({ slip }: { slip: SlipRow }) => (
  <StatusLabel tone={slip.received ? "success" : "warning"}>
    {slip.received ? "Bukti potong diterima" : "Bukti potong belum diterima"}
  </StatusLabel>
);

function Actions({ slip, onOpen }: { slip: SlipRow; onOpen: (invoiceId: string) => void }) {
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {!slip.project_archived && (
        <Button
          variant="outline"
          size="sm"
          className="min-h-10"
          onClick={() => onOpen(slip.invoice_id)}
          aria-label={`Lihat detail ${slip.invoice_number ?? slip.project_name}`}
        >
          <Eye />
          Lihat detail
        </Button>
      )}
      <SlipAction
        projectId={slip.project_id}
        invoiceId={slip.invoice_id}
        paymentId={slip.payment_id}
        received={slip.received}
        allowFile={!slip.project_archived}
      />
    </div>
  );
}

/** Every project's PPh 23 payments and the bukti potong still owed for them. */
export function SlipsTable() {
  const isMobile = useIsMobile();
  const [params, setParams] = useState<SlipParams>({ status: "missing", page: 1 });
  const form = useForm({ defaultValues: { from: ANY_MONTH, to: ANY_MONTH } });
  const { openModal } = useModalParam([INVOICE_MODAL] as const);
  const openInvoice = (invoiceId: string) => openModal(INVOICE_MODAL, invoiceId);
  const { data, isLoading, isPlaceholderData, refetch } = useSlips(params);
  const items = data?.items ?? [];

  // Marking the only row of the last page leaves it empty: step back.
  if (data && !isPlaceholderData && items.length === 0 && params.page > 1) {
    setParams({ ...params, page: params.page - 1 });
  }

  const filter = (next: Partial<SlipParams>) => setParams({ ...params, ...next, page: 1 });
  const goTo = (page: number) => setParams({ ...params, page });
  const months = recentMonths(localToday());

  const columns: TableColumn<SlipRow>[] = [
    {
      id: "client",
      header: "Klien",
      minWidth: 160,
      cell: (s) => <span className="font-medium break-words">{s.client_name || "-"}</span>,
    },
    { id: "project", header: "Proyek", minWidth: 160, cell: (s) => s.project_name },
    {
      id: "invoice",
      header: "Invoice",
      minWidth: 160,
      cell: (s) => <span className="font-mono text-sm">{s.invoice_number ?? "-"}</span>,
    },
    {
      id: "pph23",
      header: "PPh 23",
      horizontalAlign: "right",
      cell: (s) => (
        <div className="flex flex-col items-end gap-1">
          <span className="tabular-nums">{formatRupiah(s.pph23_withheld)}</span>
          {params.status === "all" && <Received slip={s} />}
        </div>
      ),
    },
    { id: "paid_on", header: "Tanggal bayar", cell: (s) => formatProjectDate(s.paid_on) },
    { id: "source", header: "Sumber", cell: (s) => SOURCE_LABEL[s.source] },
    {
      id: "actions",
      header: "Aksi",
      horizontalAlign: "right",
      cell: (s) => <Actions slip={s} onOpen={openInvoice} />,
    },
  ];

  let body: React.ReactNode;
  if (isLoading) {
    body = isMobile ? (
      <div className="space-y-3" data-testid="slips-loading">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-36 w-full rounded-2xl" />
      </div>
    ) : (
      <TableSkeleton rows={5} />
    );
  } else if (!data) {
    body = (
      <div className="space-y-3 py-6 text-center">
        <TableEmptyState message="Gagal memuat bukti potong" />
        <Button variant="outline" className="min-h-10" onClick={() => refetch()}>
          Coba lagi
        </Button>
      </div>
    );
  } else if (items.length === 0) {
    const filtered = params.from || params.to;
    body = (
      <div className="py-8">
        <TableEmptyState
          message={
            params.status === "missing" && !filtered
              ? "Semua bukti potong sudah diterima"
              : "Tidak ada pembayaran yang cocok"
          }
        />
      </div>
    );
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(s) => s.payment_id}
        renderCard={(s) => (
          <article className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs">
            <div className="min-w-0">
              <p className="font-medium break-words">{s.client_name || "-"}</p>
              <p className="text-sm break-words text-muted-foreground">{s.project_name}</p>
              <p className="font-mono text-sm break-all">{s.invoice_number ?? "-"}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold tabular-nums">{formatRupiah(s.pph23_withheld)}</p>
              {params.status === "all" && <Received slip={s} />}
            </div>
            <p className="text-sm text-muted-foreground">
              Dibayar {formatProjectDate(s.paid_on)} · {SOURCE_LABEL[s.source]}
            </p>
            <Actions slip={s} onOpen={openInvoice} />
          </article>
        )}
        pagination={{ total: data.total, page: params.page, pageSize: PAGE_SIZE, onChange: goTo }}
      />
    );
  } else {
    body = (
      <DataTable
        columns={columns}
        data={items}
        getRowId={(s) => s.payment_id}
        freezeRightColCount={1}
        pagination={{
          total: data.total,
          current: params.page,
          pageSize: PAGE_SIZE,
          onChange: goTo,
        }}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Bukti potong"
        subtitle="Bukti potong PPh 23 dari klien di semua project"
        linkComponent={Link}
      />
      <TabBar
        items={[
          { key: "missing", label: "Belum diterima" },
          { key: "all", label: "Semua" },
        ]}
        active={params.status}
        onChange={(status) => filter({ status })}
        bleed
        aria-label="Status bukti potong"
      />
      <Form {...form}>
        <div className="grid grid-cols-2 gap-3 md:max-w-md">
          <FloatingSelect
            control={form.control}
            name="from"
            label="Dari bulan"
            options={monthOptions(months.filter((m) => !params.to || m <= params.to))}
            onOptionSelect={({ value }) => filter({ from: picked(value) })}
          />
          <FloatingSelect
            control={form.control}
            name="to"
            label="Sampai bulan"
            options={monthOptions(months.filter((m) => !params.from || m >= params.from))}
            onOptionSelect={({ value }) => filter({ to: picked(value) })}
          />
        </div>
      </Form>
      {body}
      <InvoiceModal />
    </div>
  );
}
