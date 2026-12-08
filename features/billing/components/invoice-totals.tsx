import { formatRupiah, type Totals } from "../helpers/money";

/** Subtotal / DPP / PPN / Total, as the PDF prints them. */
export function InvoiceTotals({ totals, ppnEnabled }: { totals: Totals; ppnEnabled: boolean }) {
  const rows: [string, number][] = ppnEnabled
    ? [
        ["Subtotal", totals.subtotal],
        ["DPP nilai lain (11/12)", totals.dpp],
        ["PPN 12%", totals.ppn],
      ]
    : [["Subtotal", totals.subtotal]];
  return (
    <dl data-testid="invoice-totals" className="space-y-1 rounded-xl bg-muted/50 p-3 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="tabular-nums">{formatRupiah(value)}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-3 border-t pt-1 font-semibold">
        <dt>Total</dt>
        <dd className="tabular-nums">{formatRupiah(totals.total)}</dd>
      </div>
    </dl>
  );
}
