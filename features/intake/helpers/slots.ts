const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const pad = (n: number) => String(n).padStart(2, "0");

/** Wall-clock parts in WIB (fixed +07:00, no DST); null for an unparsable value. */
function wib(iso: string) {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  const d = new Date(ms + WIB_OFFSET_MS);
  return {
    key: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    weekday: DAYS[d.getUTCDay()],
    day: d.getUTCDate(),
    month: MONTHS[d.getUTCMonth()],
    year: d.getUTCFullYear(),
    time: `${pad(d.getUTCHours())}.${pad(d.getUTCMinutes())}`,
  };
}

/** "13.00" */
export const slotTime = (iso: string): string => wib(iso)?.time ?? iso;

/** "Selasa, 29 Des" */
export function slotDayShort(iso: string): string {
  const p = wib(iso);
  return p ? `${p.weekday}, ${p.day} ${p.month.slice(0, 3)}` : iso;
}

/** "Selasa, 29 Desember 2026 13.00 WIB" */
export function slotLabel(iso: string): string {
  const p = wib(iso);
  return p ? `${p.weekday}, ${p.day} ${p.month} ${p.year} ${p.time} WIB` : iso;
}

/** "Selasa, 29 Desember 2026 13.00–14.00 WIB"; without an end, the start label. */
export function slotRangeLabel(start: string, end: string | null): string {
  const p = wib(start);
  if (!p) return start;
  const e = end ? wib(end) : null;
  const range = e ? `${p.time}\u2013${e.time}` : p.time;
  return `${p.weekday}, ${p.day} ${p.month} ${p.year} ${range} WIB`;
}

/** Slots grouped by WIB date, in the order given. */
export function groupSlots(slots: string[]): { key: string; label: string; times: string[] }[] {
  const groups = new Map<string, { key: string; label: string; times: string[] }>();
  for (const iso of slots) {
    const p = wib(iso);
    if (!p) continue;
    const group = groups.get(p.key) ?? { key: p.key, label: slotDayShort(iso), times: [] };
    group.times.push(iso);
    groups.set(p.key, group);
  }
  return [...groups.values()];
}
