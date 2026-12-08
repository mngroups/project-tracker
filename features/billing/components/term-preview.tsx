import { CheckCircle2 } from "lucide-react";

import { formatRupiah, parseRupiahInput } from "../helpers/money";
import { type BillingSetupValues, middleGap, previewTerms, SETUP_MESSAGES } from "../helpers/setup";

type Milestone = { id: string; title: string };

/** What the scheme will create, with the same split and labels the API uses. */
export function TermPreview({
  values,
  milestones,
}: {
  values: BillingSetupValues;
  milestones: readonly Milestone[];
}) {
  if (values.scheme === "retainer") {
    const amount = parseRupiahInput(values.retainer_amount) ?? 0;
    return (
      <p className="rounded-xl bg-muted/50 p-3 text-sm" data-testid="term-preview">
        Draft invoice {formatRupiah(amount)} dibuat setiap tanggal {values.retainer_day || "-"}{" "}
        selama project berjalan.
      </p>
    );
  }
  const terms = previewTerms(values, milestones);
  const contract = parseRupiahInput(values.contract_value) ?? 0;
  const percentSum = terms.reduce((s, t) => s + (t.percent ?? 0), 0);
  const amountSum = terms.reduce((s, t) => s + t.amount, 0);
  const gap = values.scheme === "dp_terms" ? middleGap(values.middle) : null;
  const sumOk =
    values.scheme === "dp_terms" ? percentSum === 100 : contract > 0 && amountSum === contract;
  const ok = sumOk && !gap;
  const error = !sumOk
    ? values.scheme === "dp_terms"
      ? SETUP_MESSAGES.percentSum
      : SETUP_MESSAGES.amountSum
    : gap;

  return (
    <div className="space-y-2 rounded-xl bg-muted/50 p-3 text-sm" data-testid="term-preview">
      <ol className="space-y-1.5">
        {terms.map((t, i) => (
          <li key={`${t.label}-${i}`} className="flex items-start justify-between gap-3">
            <span className="min-w-0">
              <span className="font-medium break-words">{t.label}</span>
              <span className="block text-xs text-muted-foreground">{t.trigger}</span>
            </span>
            <span className="shrink-0 text-right tabular-nums">
              {formatRupiah(t.amount)}
              {t.percent !== null && (
                <span className="block text-xs text-muted-foreground">{t.percent}%</span>
              )}
            </span>
          </li>
        ))}
      </ol>
      {ok ? (
        <p className="flex items-center gap-1.5 border-t pt-2 font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="size-4" aria-hidden />
          {values.scheme === "dp_terms" ? "Total 100%" : `Total ${formatRupiah(amountSum)}`}
        </p>
      ) : (
        <p role="alert" className="border-t pt-2 font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
