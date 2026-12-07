"use client";

import { useIsMobile } from "@mono/hooks";
import { Button, DataTable, StatusLabel, type TableColumn } from "@mono/ui";
import { Eye, FilePlus2 } from "lucide-react";

import { formatProjectDate } from "@/features/projects/helpers/format-date";

import { formatRupiah } from "../helpers/money";
import { type PaymentTerm, TERM_STATUS_LABEL, type TermStatus, TRIGGER_LABEL } from "../schema";

const STATUS_TONE: Record<TermStatus, "default" | "info" | "success" | "danger"> = {
  scheduled: "default",
  invoiced: "info",
  paid: "success",
  cancelled: "danger",
};

type Milestone = { id: string; title: string };

export function triggerText(term: PaymentTerm, milestones: readonly Milestone[]): string {
  if (term.trigger === "milestone_approved") {
    const m = milestones.find((x) => x.id === term.milestone_id);
    return m ? `Milestone "${m.title}"` : TRIGGER_LABEL.milestone_approved;
  }
  if (term.trigger === "date" && term.due_on) return `Tanggal ${formatProjectDate(term.due_on)}`;
  return TRIGGER_LABEL[term.trigger];
}

/** Only terms nothing else will bill: manual ones, and dated ones before their day. */
const canDraft = (t: PaymentTerm) =>
  t.status === "scheduled" && (t.trigger === "manual" || t.trigger === "date");

type Props = {
  terms: PaymentTerm[];
  milestones: readonly Milestone[];
  canManage: boolean;
  onOpenInvoice: (invoiceId: string) => void;
  onDraft: (termId: string) => void;
  draftingId: string | null;
};

function TermAction({
  term,
  canManage,
  onOpenInvoice,
  onDraft,
  draftingId,
}: Props & { term: PaymentTerm }) {
  if (term.invoice_id) {
    const id = term.invoice_id;
    return (
      <Button
        variant="outline"
        size="sm"
        className="min-h-10"
        onClick={() => onOpenInvoice(id)}
        aria-label={`Lihat detail ${term.label}`}
      >
        <Eye />
        Lihat detail
      </Button>
    );
  }
  if (canManage && canDraft(term)) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="min-h-10"
        disabled={draftingId !== null}
        onClick={() => onDraft(term.id)}
        aria-label={`Buat invoice ${term.label}`}
      >
        <FilePlus2 />
        Buat invoice
      </Button>
    );
  }
  return <span className="text-muted-foreground">-</span>;
}

const Status = ({ status }: { status: TermStatus }) => (
  <StatusLabel tone={STATUS_TONE[status]}>{TERM_STATUS_LABEL[status]}</StatusLabel>
);

export function TermsTable(props: Props) {
  const isMobile = useIsMobile();
  const { terms, milestones } = props;
  // The API counts positions from 0; people count terms from 1.
  const numberOf = new Map(terms.map((t, i) => [t.id, i + 1]));

  if (isMobile) {
    return (
      <ul className="space-y-2" aria-label="Termin pembayaran">
        {terms.map((t) => (
          <li key={t.id} className="rounded-2xl border bg-card p-4 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Termin {numberOf.get(t.id)}</p>
                <p className="font-semibold break-words">{t.label}</p>
              </div>
              <Status status={t.status} />
            </div>
            <p className="mt-2 font-semibold tabular-nums">{formatRupiah(t.amount)}</p>
            <p className="text-sm text-muted-foreground">{triggerText(t, milestones)}</p>
            <div className="mt-3 flex justify-end">
              <TermAction {...props} term={t} />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  const columns: TableColumn<PaymentTerm>[] = [
    { id: "position", header: "#", cell: (t) => numberOf.get(t.id) },
    {
      id: "label",
      header: "Termin",
      minWidth: 160,
      cell: (t) => <span className="font-medium break-words">{t.label}</span>,
    },
    {
      id: "amount",
      header: "Nilai",
      horizontalAlign: "right",
      cell: (t) => (
        <span className="tabular-nums">
          {formatRupiah(t.amount)}
          {t.percent !== null && (
            <span className="ml-1 text-xs text-muted-foreground">({t.percent}%)</span>
          )}
        </span>
      ),
    },
    { id: "trigger", header: "Pemicu", minWidth: 160, cell: (t) => triggerText(t, milestones) },
    { id: "status", header: "Status", cell: (t) => <Status status={t.status} /> },
    {
      id: "actions",
      header: "Aksi",
      horizontalAlign: "right",
      cell: (t) => <TermAction {...props} term={t} />,
    },
  ];
  return <DataTable columns={columns} data={terms} freezeRightColCount={1} />;
}
