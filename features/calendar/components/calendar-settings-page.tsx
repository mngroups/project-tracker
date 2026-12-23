"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  DynamicModal,
  FloatingInput,
  FloatingSelect,
  Form,
  PageHeader,
  Skeleton,
} from "@mono/ui";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { toast } from "@/lib/toast";

import {
  useCalendar,
  useConnectCalendar,
  useDisconnectCalendar,
  useSaveCalendarSettings,
} from "../hooks/use-calendar";
import { type CalendarSettings, SLOT_MINUTES, WEEKDAYS } from "../schema";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const formSchema = z
  .object({
    work_days: z.array(z.number()).min(1, "Pilih minimal satu hari kerja"),
    work_start: z.string().regex(TIME, "Format jam HH:MM"),
    work_end: z.string().regex(TIME, "Format jam HH:MM"),
    slot_minutes: z.string(),
    min_notice_hours: z.string().regex(/^\d+$/, "Isi angka 0-168"),
    horizon_days: z.string().regex(/^\d+$/, "Isi angka 1-60"),
  })
  .refine((v) => v.work_start < v.work_end, {
    message: "Jam mulai harus lebih awal dari jam selesai",
    path: ["work_end"],
  })
  .refine((v) => Number(v.min_notice_hours) <= 168, {
    message: "Maksimal 168 jam",
    path: ["min_notice_hours"],
  })
  .refine((v) => Number(v.horizon_days) >= 1 && Number(v.horizon_days) <= 60, {
    message: "Isi 1-60 hari",
    path: ["horizon_days"],
  });
type Values = z.infer<typeof formSchema>;

const SLOT_OPTIONS = SLOT_MINUTES.map((m) => ({ value: String(m), label: `${m} menit` }));

/** Every half hour of the day, `HH:MM`. */
const HALF_HOURS = Array.from({ length: 48 }, (_, i) => {
  const h = String(Math.floor(i / 2)).padStart(2, "0");
  return `${h}:${i % 2 ? "30" : "00"}`;
});

/** The half hours, plus a saved time that is off the half hour so it still shows. */
function timeOptions(current: string) {
  const values =
    current && !HALF_HOURS.includes(current) ? [...HALF_HOURS, current].sort() : HALF_HOURS;
  return values.map((v) => ({ value: v, label: v }));
}

const toValues = (s: CalendarSettings): Values => ({
  work_days: s.work_days,
  work_start: s.work_start,
  work_end: s.work_end,
  slot_minutes: String(s.slot_minutes),
  min_notice_hours: String(s.min_notice_hours),
  horizon_days: String(s.horizon_days),
});
const toBody = (v: Values): CalendarSettings => ({
  work_days: [...v.work_days].sort((a, b) => a - b),
  work_start: v.work_start,
  work_end: v.work_end,
  slot_minutes: Number(v.slot_minutes),
  min_notice_hours: Number(v.min_notice_hours),
  horizon_days: Number(v.horizon_days),
});

const SECTION = "space-y-3 rounded-2xl border bg-card p-4 md:p-6";
const HEADING = "text-base font-semibold";

function SettingsForm({ settings }: { settings: CalendarSettings }) {
  const save = useSaveCalendarSettings();
  const form = useForm<Values>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: toValues(settings),
  });
  useEffect(() => {
    form.reset(toValues(settings));
  }, [settings, form]);

  const days = form.watch("work_days");
  const toggle = (day: number) =>
    form.setValue(
      "work_days",
      days.includes(day) ? days.filter((d) => d !== day) : [...days, day],
      { shouldDirty: true, shouldValidate: true }
    );
  const submit = form.handleSubmit((values) => save.mutate(toBody(values)));
  const { isDirty, isValid, errors } = form.formState;

  return (
    <Form {...form}>
      <form onSubmit={submit} className={`${SECTION} space-y-4`}>
        <h2 className={HEADING}>Jadwal discovery</h2>
        <div className="space-y-2">
          <p className="text-sm font-medium">Hari kerja</p>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((d) => (
              <Button
                key={d.value}
                type="button"
                size="sm"
                variant={days.includes(d.value) ? "default" : "outline"}
                aria-pressed={days.includes(d.value)}
                onClick={() => toggle(d.value)}
              >
                {d.label}
              </Button>
            ))}
          </div>
          {errors.work_days && (
            <p className="text-sm text-destructive">{errors.work_days.message}</p>
          )}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <FloatingSelect
            control={form.control}
            name="work_start"
            label="Jam mulai"
            options={timeOptions(form.watch("work_start"))}
          />
          <FloatingSelect
            control={form.control}
            name="work_end"
            label="Jam selesai"
            options={timeOptions(form.watch("work_end"))}
          />
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <FloatingSelect
            control={form.control}
            name="slot_minutes"
            label="Durasi sesi"
            options={SLOT_OPTIONS}
          />
          <FloatingInput
            control={form.control}
            name="min_notice_hours"
            label="Minimal pemesanan (jam)"
            inputMode="numeric"
          />
          <FloatingInput
            control={form.control}
            name="horizon_days"
            label="Jangkauan (hari)"
            inputMode="numeric"
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={save.isPending || !isDirty || !isValid}>
            {save.isPending && <Loader2 className="animate-spin" />}
            Simpan
          </Button>
        </div>
      </form>
    </Form>
  );
}

/** Pengaturan → Kalender discovery: connects marketing's Google Calendar and sets bookable hours. */
export function CalendarSettingsPage() {
  const { data, isLoading } = useCalendar();
  const connect = useConnectCalendar();
  const disconnect = useDisconnectCalendar();
  const [confirming, setConfirming] = useState(false);

  // Google sends the browser back with ?status=connected|error: toast once, then clean the URL.
  const status = useSearchParams().get("status");
  const handled = useRef(false);
  useEffect(() => {
    if (handled.current || (status !== "connected" && status !== "error")) return;
    handled.current = true;
    if (status === "connected") toast.success("Google Calendar berhasil dihubungkan");
    else toast.error("Gagal menghubungkan Google Calendar");
    window.history.replaceState(null, "", window.location.pathname);
  }, [status]);

  const connectButton = (label: string) => (
    <Button type="button" onClick={() => connect.mutate()} disabled={connect.isPending}>
      {connect.isPending && <Loader2 className="animate-spin" />}
      {label}
    </Button>
  );

  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 space-y-6">
      <PageHeader
        title="Kalender discovery"
        subtitle="Hubungkan Google Calendar agar calon klien bisa memesan sesi discovery di jam kosong"
        linkComponent={Link}
      />
      {isLoading || !data ? (
        <div className="space-y-4" data-testid="calendar-loading">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      ) : !data.configured ? (
        <p className="rounded-2xl border bg-muted/40 p-4 text-sm">
          Integrasi Google Calendar belum diatur
        </p>
      ) : !data.connected ? (
        <section className={SECTION}>
          {connectButton("Hubungkan Google Calendar")}
          <p className="text-sm text-muted-foreground">
            Google akan menampilkan peringatan 'aplikasi belum diverifikasi'. Pilih Lanjutan → Buka,
            lalu izinkan akses kalender.
          </p>
        </section>
      ) : (
        <>
          <section className={`${SECTION} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">Terhubung sebagai</p>
                <p className="truncate font-medium">{data.google_email}</p>
              </div>
              <Button type="button" variant="outline" onClick={() => setConfirming(true)}>
                Putuskan
              </Button>
            </div>
            {data.last_error && (
              <div
                role="alert"
                className="space-y-3 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <p>{data.last_error}</p>
                {connectButton("Hubungkan ulang")}
              </div>
            )}
          </section>
          <SettingsForm settings={data.settings} />
        </>
      )}
      <DynamicModal
        open={confirming}
        onOpenChange={setConfirming}
        title="Putuskan Google Calendar?"
        description="Calon klien tidak bisa lagi memesan jadwal discovery sampai kalender dihubungkan kembali."
        variant="danger"
        confirmLabel="Putuskan"
        loading={disconnect.isPending}
        onConfirm={() => disconnect.mutate(undefined, { onSuccess: () => setConfirming(false) })}
        testId="confirm-disconnect-calendar"
        confirmTestId="confirm-disconnect-calendar-confirm"
      />
    </div>
  );
}
