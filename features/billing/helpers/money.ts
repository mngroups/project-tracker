/** Money math mirrored from the API (`features/billing/money.ts`): previews must match it. */

export type Totals = { subtotal: number; dpp: number; ppn: number; total: number };

/** `15000000` → `"Rp 15.000.000"`. */
export function formatRupiah(n: number): string {
  const digits = Math.trunc(Math.abs(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${n < 0 ? "-" : ""}Rp ${digits}`;
}

/** What a user typed (`"Rp 15.000.000"`) as whole rupiah; null when there are no digits. */
export function parseRupiahInput(text: string): number | null {
  const digits = text.replace(/\D/g, "");
  return digits ? Number(digits) : null;
}

/** PPN 12% on DPP nilai lain (11/12), both rounded down. */
export function computeTotals(subtotal: number, ppnEnabled: boolean): Totals {
  if (!ppnEnabled) return { subtotal, dpp: 0, ppn: 0, total: subtotal };
  const dpp = Math.floor((subtotal * 11) / 12);
  const ppn = Math.floor((dpp * 12) / 100);
  return { subtotal, dpp, ppn, total: subtotal + ppn };
}

/** Parts rounded down; the last takes the remainder. */
export function splitByPercent(total: number, percents: readonly number[]): number[] {
  const parts = percents.map((p) => Math.floor((total * p) / 100));
  const rest = total - parts.reduce((a, b) => a + b, 0);
  if (parts.length > 0) parts[parts.length - 1] = (parts.at(-1) ?? 0) + rest;
  return parts;
}
