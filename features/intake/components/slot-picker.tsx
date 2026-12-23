"use client";

import { PlainButton, Skeleton } from "@mono/ui";
import { cn } from "@mono/utils";
import { useEffect, useMemo, useRef, useState } from "react";

import { groupSlots, slotTime } from "../helpers/slots";
import type { Question, Slots } from "../schema";

/** What the wizard knows about the calendar: still loading, or the (possibly unavailable) slots. */
export type SlotsState = { loading: boolean; data?: Slots; notice?: string };

const PILL =
  "min-h-11 rounded-full border bg-card px-4 py-2 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";
const ON = "border-primary bg-primary/10 font-medium";

/** Date chips (scroll sideways on a phone), then that date's times as a wrapping button grid. */
export function SlotPicker({
  q,
  value,
  onChange,
  state,
  error,
}: {
  q: Question;
  value: string;
  onChange: (iso: string) => void;
  state: SlotsState;
  error?: string;
}) {
  const days = useMemo(() => groupSlots(state.data?.slots ?? []), [state.data]);
  const pickedDay = days.find((d) => d.times.includes(value))?.key;
  const [chosenDay, setChosenDay] = useState<string>();
  const day = days.find((d) => d.key === (chosenDay ?? pickedDay)) ?? days[0];
  const ref = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    if (state.notice) ref.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [state.notice]);

  return (
    <fieldset
      ref={ref}
      id={q.id}
      className="min-w-0 space-y-3"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${q.id}-error` : undefined}
    >
      <legend className="mb-2 text-sm font-medium">{`${q.label} *`}</legend>
      {state.notice && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.notice}
        </p>
      )}
      {state.loading || !day ? (
        <div className="space-y-3" data-testid="slot-skeleton">
          <Skeleton className="h-11 w-full rounded-full" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" data-testid="slot-days">
            {days.map((d) => (
              <PlainButton
                key={d.key}
                type="button"
                aria-pressed={d.key === day.key}
                onClick={() => setChosenDay(d.key)}
                className={cn(PILL, "shrink-0 whitespace-nowrap", d.key === day.key && ON)}
              >
                {d.label}
              </PlainButton>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2 md:grid-cols-4" data-testid="slot-times">
            {day.times.map((iso) => (
              <PlainButton
                key={iso}
                type="button"
                aria-pressed={iso === value}
                onClick={() => onChange(iso)}
                className={cn(PILL, "rounded-xl", iso === value && ON)}
              >
                {slotTime(iso)}
              </PlainButton>
            ))}
          </div>
          <p className="px-1 text-xs text-muted-foreground">
            Waktu dalam WIB · durasi {state.data?.slot_minutes} menit
          </p>
        </>
      )}
      {error && (
        <p id={`${q.id}-error`} role="alert" className="px-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
