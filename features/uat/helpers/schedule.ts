import dayjs from "@mono/utils/dayjs";

import { formatDateTime } from "@/lib/datetime";

import type { UatSession } from "../schema";

/** Local calendar date + "HH:mm" (viewer's zone) to the ISO UTC instant the API takes. */
export function toStartsAt(date: string, time: string): string {
  return dayjs(`${date}T${time}`).toISOString();
}

export function splitStartsAt(iso: string): { date: string; time: string } {
  const d = dayjs(iso);
  return { date: d.format("YYYY-MM-DD"), time: d.format("HH:mm") };
}

/** Quarter-hour slots, 06:00-21:45. */
export const TIME_OPTIONS = Array.from({ length: 64 }, (_, i) => {
  const minutes = 6 * 60 + i * 15;
  const value = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  return { label: value, value };
});

/** The slots plus the current value when it is off the grid (an edited session at 22:10). */
export function timeOptions(current: string) {
  if (!current || TIME_OPTIONS.some((o) => o.value === current)) return TIME_OPTIONS;
  return [...TIME_OPTIONS, { label: current, value: current }].sort((a, b) =>
    a.value.localeCompare(b.value)
  );
}

export const DURATION_OPTIONS = [30, 45, 60, 90, 120, 180].map((m) => ({
  label: m >= 60 && m % 60 === 0 ? `${m / 60} jam` : `${m} menit`,
  value: String(m),
}));

const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/** "Kamis, 5 Des 14:00" in the viewer's zone. */
export function formatUatWhen(iso: string): string {
  const d = dayjs(iso);
  return `${DAY_NAMES[d.day()]}, ${formatDateTime(iso, "D MMM HH:mm")}`;
}

const gcalStamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, "");

/** Google Calendar "add event" link, built client-side (times as UTC). */
export function googleCalendarUrl(
  session: Pick<UatSession, "starts_at" | "ends_at" | "meeting_url" | "notes">,
  opts: { title: string; stagingUrl: string | null }
): string {
  const details = [
    opts.stagingUrl && `Staging: ${opts.stagingUrl}`,
    session.meeting_url && `Meeting: ${session.meeting_url}`,
    session.notes,
  ]
    .filter(Boolean)
    .join("\n");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: opts.title,
    dates: `${gcalStamp(session.starts_at)}/${gcalStamp(session.ends_at)}`,
    details,
  });
  if (session.meeting_url) params.set("location", session.meeting_url);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function scenarioProgress(session: Pick<UatSession, "scenarios">) {
  const total = session.scenarios.length;
  const passed = session.scenarios.filter((s) => s.result === "passed").length;
  const failed = session.scenarios.filter((s) => s.result === "failed").length;
  return { total, passed, failed, tested: passed + failed, allTested: passed + failed === total };
}
