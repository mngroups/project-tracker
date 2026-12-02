import { localHour } from "@/lib/datetime";

export function greeting(
  now: Date = new Date()
): "Selamat pagi" | "Selamat siang" | "Selamat sore" | "Selamat malam" {
  const hour = localHour(now);
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}
