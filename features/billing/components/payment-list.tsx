"use client";

import { Button, StatusLabel } from "@mono/ui";
import { Trash2 } from "lucide-react";
import { useState } from "react";

import { formatProjectDate } from "@/features/projects/helpers/format-date";

import { formatRupiah } from "../helpers/money";
import type { InvoiceDetail } from "../schema";
import { DeletePaymentModal } from "./delete-payment-modal";
import { SlipAction } from "./slip-action";

type Payment = InvoiceDetail["payments"][number];

type Props = {
  projectId: string;
  invoiceId: string;
  payments: Payment[];
  removingId: string | null;
  /** `reason` comes with an online payment only; `done` closes its modal. */
  onRemove: (id: string, reason?: string, done?: () => void) => void;
};

const source = (p: Payment) => (p.source === "midtrans" ? "Midtrans" : p.recorded_by_name);

export function PaymentList({ projectId, invoiceId, payments, removingId, onRemove }: Props) {
  /** The online payment whose reason is being asked. */
  const [deleting, setDeleting] = useState<string | null>(null);

  if (payments.length === 0) {
    return <p className="text-sm text-muted-foreground">Belum ada pembayaran.</p>;
  }
  return (
    <>
      <ul className="divide-y rounded-xl border" aria-label="Pembayaran">
        {payments.map((p) => (
          <li key={p.id} className="space-y-2 p-3 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p
                  className={`font-medium tabular-nums ${p.deleted ? "text-muted-foreground line-through" : ""}`}
                >
                  {formatRupiah(p.amount_received)}
                </p>
                <p className="text-muted-foreground">
                  {formatProjectDate(p.paid_on)}
                  {p.pph23_withheld > 0 && ` · PPh 23 ${formatRupiah(p.pph23_withheld)}`}
                </p>
                {source(p) && <p className="break-words text-muted-foreground">{source(p)}</p>}
                {p.reference && <p className="break-words text-muted-foreground">{p.reference}</p>}
                {p.deleted && (
                  <p className="break-words text-destructive">
                    {p.delete_reason ? `Dihapus: ${p.delete_reason}` : "Dihapus"}
                  </p>
                )}
              </div>
              {!p.deleted && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-10 shrink-0"
                  disabled={removingId !== null}
                  onClick={() => (p.source === "midtrans" ? setDeleting(p.id) : onRemove(p.id))}
                  aria-label={`Hapus pembayaran ${formatProjectDate(p.paid_on)}`}
                >
                  <Trash2 />
                </Button>
              )}
            </div>
            {!p.deleted && p.pph23_withheld > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusLabel tone={p.pph23_slip_received ? "success" : "warning"}>
                  {p.pph23_slip_received ? "Bukti potong diterima" : "Bukti potong belum diterima"}
                </StatusLabel>
                <SlipAction
                  projectId={projectId}
                  invoiceId={invoiceId}
                  paymentId={p.id}
                  received={p.pph23_slip_received}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
      {deleting && (
        <DeletePaymentModal
          pending={removingId === deleting}
          onClose={() => setDeleting(null)}
          onConfirm={(reason) => onRemove(deleting, reason, () => setDeleting(null))}
        />
      )}
    </>
  );
}
