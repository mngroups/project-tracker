import { formatDateTime, isSameLocalDay } from "@/lib/datetime";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export function relativeTime(iso: string, now: Date = new Date()): string {
  const diff = now.getTime() - new Date(iso).getTime();
  if (diff < MIN) return "baru saja";
  if (diff < HOUR) return `${Math.floor(diff / MIN)} menit lalu`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)} jam lalu`;
  if (diff < 2 * DAY) return "kemarin";
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)} hari lalu`;
  return formatDateTime(iso, "D MMM YYYY");
}

/** Local calendar-day heading: "Hari ini", "Kemarin", else "Kamis, 19 Nov". */
export function dayGroupLabel(iso: string, now: Date = new Date()): string {
  if (isSameLocalDay(iso, now)) return "Hari ini";
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameLocalDay(iso, yesterday)) return "Kemarin";
  return `${DAY_NAMES[new Date(iso).getDay()]}, ${formatDateTime(iso, "D MMM")}`;
}
