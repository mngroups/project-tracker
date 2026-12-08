import { Button } from "@mono/ui";
import { Trash2 } from "lucide-react";

import { formatProjectDate } from "@/features/projects/helpers/format-date";

import { formatRupiah } from "../helpers/money";
import type { InvoiceDetail } from "../schema";

type Payment = InvoiceDetail["payments"][number];

export function PaymentList({
  payments,
  removingId,
  onRemove,
}: {
  payments: Payment[];
  removingId: string | null;
  onRemove?: (id: string) => void;
}) {
  if (payments.length === 0) {
    return <p className="text-sm text-muted-foreground">Belum ada pembayaran.</p>;
  }
  return (
    <ul className="divide-y rounded-xl border" aria-label="Pembayaran">
      {payments.map((p) => (
        <li key={p.id} className="flex items-start justify-between gap-3 p-3 text-sm">
          <div className="min-w-0">
            <p className="font-medium tabular-nums">{formatRupiah(p.amount_received)}</p>
            <p className="text-muted-foreground">
              {formatProjectDate(p.paid_on)}
              {p.pph23_withheld > 0 && ` · PPh 23 ${formatRupiah(p.pph23_withheld)}`}
            </p>
            {p.reference && <p className="break-words text-muted-foreground">{p.reference}</p>}
          </div>
          {onRemove && (
            <Button
              variant="ghost"
              size="sm"
              className="min-h-10 shrink-0"
              disabled={removingId !== null}
              onClick={() => onRemove(p.id)}
              aria-label={`Hapus pembayaran ${formatProjectDate(p.paid_on)}`}
            >
              <Trash2 />
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
