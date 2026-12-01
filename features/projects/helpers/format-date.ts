import { formatWitaDateTime } from "@mono/utils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/**
 * `YYYY-MM-DD` → "1 Mar 2026". Works on the string, not a `Date`, so a calendar
 * date never shifts with the viewer's timezone.
 */
export function formatProjectDate(value: string | null): string {
  if (!value) return "-";
  const [year, month, day] = value.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`;
}

/** A BE timestamp → its WITA calendar day, e.g. "1 Okt 2026". */
export function formatProjectDay(timestamp: string): string {
  return formatProjectDate(formatWitaDateTime(timestamp, "YYYY-MM-DD"));
}

/** A BE timestamp → "1 Okt 2026, 14:30 WITA". */
export function formatProjectDateTime(timestamp: string): string {
  return `${formatProjectDay(timestamp)}, ${formatWitaDateTime(timestamp, "HH:mm")} WITA`;
}

/** `YYYY-MM-DD` → "18 Des" (no year). */
export function formatShortDate(value: string): string {
  const [, month, day] = value.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]}`;
}

/** The week starting at `weekStart` (`YYYY-MM-DD`) as "16–22 Nov" or "30 Nov–6 Des". */
export function formatWeekRange(weekStart: string): string {
  const [y, m, d] = weekStart.split("-").map(Number);
  const end = new Date(Date.UTC(y, m - 1, d + 6)).toISOString().slice(0, 10);
  const start = formatShortDate(weekStart);
  const last = formatShortDate(end);
  const [startDay, startMonth] = start.split(" ");
  const [endDay, endMonth] = last.split(" ");
  return startMonth === endMonth ? `${startDay}–${endDay} ${endMonth}` : `${start}–${last}`;
}
