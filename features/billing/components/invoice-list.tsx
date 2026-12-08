"use client";

import { useIsMobile } from "@mono/hooks";
import { Button, DataTable, StatusLabel, type TableColumn } from "@mono/ui";
import { Download, Eye } from "lucide-react";

import { formatProjectDate } from "@/features/projects/helpers/format-date";

import { formatRupiah } from "../helpers/money";
import { INVOICE_STATUS_LABEL, INVOICE_STATUS_TONE, type InvoiceSummary } from "../schema";

export const invoicePdfHref = (id: string) => `/invoices/${encodeURIComponent(id)}/pdf`;
const nameOf = (i: InvoiceSummary) => i.number ?? "Draft invoice";

function Actions({ invoice, onOpen }: { invoice: InvoiceSummary; onOpen: (id: string) => void }) {
  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button
        variant="outline"
        size="sm"
        className="min-h-10"
        onClick={() => onOpen(invoice.id)}
        aria-label={`Lihat detail ${nameOf(invoice)}`}
      >
        <Eye />
        Lihat detail
      </Button>
      <Button asChild variant="ghost" size="sm" className="min-h-10">
        <a
          href={invoicePdfHref(invoice.id)}
          target="_blank"
          rel="noopener"
          aria-label={`Unduh PDF ${nameOf(invoice)}`}
        >
          <Download />
          Unduh PDF
        </a>
      </Button>
    </div>
  );
}

const Status = ({ invoice }: { invoice: InvoiceSummary }) => (
  <StatusLabel tone={INVOICE_STATUS_TONE[invoice.status]}>
    {INVOICE_STATUS_LABEL[invoice.status]}
  </StatusLabel>
);

const Number = ({ invoice }: { invoice: InvoiceSummary }) =>
  invoice.number ? (
    <span className="font-mono text-sm">{invoice.number}</span>
  ) : (
    <StatusLabel tone="default">Draft</StatusLabel>
  );

export function InvoiceList({
  invoices,
  onOpen,
}: {
  invoices: InvoiceSummary[];
  onOpen: (id: string) => void;
}) {
  const isMobile = useIsMobile();
  if (invoices.length === 0) {
    return (
      <p className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground">
        Belum ada invoice.
      </p>
    );
  }

  if (isMobile) {
    return (
      <ul className="space-y-2" aria-label="Invoice">
        {invoices.map((i) => (
          <li key={i.id} className="rounded-2xl border bg-card p-4 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <Number invoice={i} />
              <Status invoice={i} />
            </div>
            <p className="mt-2 font-semibold tabular-nums">{formatRupiah(i.total)}</p>
            <p className="text-sm text-muted-foreground">
              Jatuh tempo {formatProjectDate(i.due_date)}
            </p>
            <div className="mt-3">
              <Actions invoice={i} onOpen={onOpen} />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  const columns: TableColumn<InvoiceSummary>[] = [
    { id: "number", header: "Nomor", minWidth: 180, cell: (i) => <Number invoice={i} /> },
    { id: "issue_date", header: "Tanggal", cell: (i) => formatProjectDate(i.issue_date) },
    { id: "due_date", header: "Jatuh tempo", cell: (i) => formatProjectDate(i.due_date) },
    {
      id: "total",
      header: "Total",
      horizontalAlign: "right",
      cell: (i) => <span className="tabular-nums">{formatRupiah(i.total)}</span>,
    },
    { id: "status", header: "Status", cell: (i) => <Status invoice={i} /> },
    {
      id: "actions",
      header: "Aksi",
      horizontalAlign: "right",
      cell: (i) => <Actions invoice={i} onOpen={onOpen} />,
    },
  ];
  return <DataTable columns={columns} data={invoices} freezeRightColCount={1} />;
}
