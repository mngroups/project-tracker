import { cn } from "@mono/utils";
import { Banknote, FileText, type LucideIcon, Wallet, WalletCards } from "lucide-react";

import { formatRupiah } from "../helpers/money";
import type { ProjectBilling } from "../schema";

type Tile = {
  key: keyof ProjectBilling["totals"];
  label: string;
  icon: LucideIcon;
  tone: string;
};

const TILES: Tile[] = [
  { key: "contract", label: "Nilai kontrak", icon: FileText, tone: "bg-primary/10 text-primary" },
  {
    key: "billed",
    label: "Ditagih",
    icon: WalletCards,
    tone: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  },
  {
    key: "received",
    label: "Diterima",
    icon: Banknote,
    tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  },
  {
    key: "outstanding",
    // Issued and not yet paid (piutang), not what is left of the contract.
    label: "Belum dibayar",
    icon: Wallet,
    tone: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  },
];

/** Same tile styling as the project list's summary, with rupiah amounts. */
export function BillingSummaryTiles({ totals }: { totals: ProjectBilling["totals"] }) {
  return (
    <div data-testid="billing-tiles" className="grid grid-cols-2 gap-2 md:gap-4 xl:grid-cols-4">
      {TILES.map(({ key, label, icon: Icon, tone }) => (
        <div
          key={key}
          data-testid={`billing-${key}`}
          className="min-w-0 rounded-2xl border bg-card p-3 shadow-xs md:p-5"
        >
          <span
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-lg md:size-9 md:rounded-xl",
              tone
            )}
          >
            <Icon className="size-4 md:size-5" aria-hidden />
          </span>
          <p className="mt-2 text-base font-bold break-words tabular-nums md:mt-3 md:text-xl">
            {formatRupiah(totals[key])}
          </p>
          <p className="text-xs leading-tight text-muted-foreground md:text-sm">{label}</p>
        </div>
      ))}
    </div>
  );
}
