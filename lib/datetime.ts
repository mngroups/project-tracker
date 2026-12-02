import dayjs from "@mono/utils/dayjs";

// Timestamps (ISO instants) render in the viewer's own timezone: dayjs stays in
// local mode here, never `.tz()`. Date-only strings (`due_date`, `week_start`)
// are timezone-free and are formatted as-is elsewhere, not through this module.

const DAY_FORMAT = "YYYY-MM-DD";

type DateInput = string | Date;

/** An instant formatted in the viewer's local zone, e.g. "1 Okt 2026, 14:30". */
export function formatDateTime(value: DateInput, format = "D MMM YYYY, HH:mm"): string {
  return dayjs(value).format(format);
}

/** An instant's local calendar day as `YYYY-MM-DD`. */
export function formatDay(value: DateInput): string {
  return dayjs(value).format(DAY_FORMAT);
}

/** Today's `YYYY-MM-DD` in the browser's zone. */
export function localToday(now: Date = new Date()): string {
  return formatDay(now);
}

export function isSameLocalDay(a: DateInput, b: DateInput): boolean {
  return formatDay(a) === formatDay(b);
}

/** Hour of day (0-23) in the viewer's zone. */
export function localHour(date: DateInput = new Date()): number {
  return dayjs(date).hour();
}

/** Local midnight of the Monday of `date`'s week. */
export function weekStartLocal(date: DateInput = new Date()): Date {
  const day = dayjs(date).startOf("day");
  return day.subtract((day.day() + 6) % 7, "day").toDate();
}
