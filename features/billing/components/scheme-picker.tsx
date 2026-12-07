"use client";

import { Button, FloatingInput, FloatingSelect, FormDatePicker } from "@mono/ui";
import { cn } from "@mono/utils";
import { Plus, Trash2 } from "lucide-react";
import { type UseFormReturn, useFieldArray, useWatch } from "react-hook-form";

import { type BillingSetupValues, resizeMiddle, type SetupScheme } from "../helpers/setup";
import { SCHEME_LABEL } from "../schema";

type Milestone = { id: string; title: string };
type Props = {
  form: UseFormReturn<BillingSetupValues>;
  milestones: readonly Milestone[];
  schemes: readonly SetupScheme[];
};

function Choice({
  pressed,
  onClick,
  small = false,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  /** Segment inside a muted track instead of a standalone outline button. */
  small?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant={small ? "ghost" : "outline"}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "min-h-10",
        small ? "flex-1 px-3 md:flex-none" : "w-full",
        pressed &&
          (small ? "bg-card text-primary shadow-xs" : "border-primary bg-primary/10 text-primary")
      )}
    >
      {children}
    </Button>
  );
}

function DpTermsFields({ form, milestones }: Omit<Props, "schemes">) {
  const percents = useFieldArray({ control: form.control, name: "percents" });
  const middle = useWatch({ control: form.control, name: "middle" });
  const opts = { shouldDirty: true, shouldValidate: true } as const;
  const sync = (count: number) =>
    form.setValue("middle", resizeMiddle(form.getValues("middle"), count), opts);
  const milestoneOptions = milestones.map((m) => ({ label: m.title, value: m.id }));
  const last = percents.fields.length - 1;

  return (
    <div className="space-y-3">
      <ol className="divide-y rounded-xl border" aria-label="Termin">
        {percents.fields.map((field, i) => {
          const label = i === 0 ? "DP" : i === last ? "Pelunasan" : `Termin ${i + 1}`;
          const row = i > 0 && i < last ? middle[i - 1] : undefined;
          return (
            <li key={field.id} aria-label={label} className="space-y-3 p-3">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{label}</p>
                  {!row && (
                    <p className="text-xs text-muted-foreground">
                      {i === 0 ? "Ditagih saat proyek mulai" : "Ditagih saat proyek selesai"}
                    </p>
                  )}
                </div>
                <div className="w-24 shrink-0">
                  <FloatingInput
                    control={form.control}
                    name={`percents.${i}.value`}
                    label="0"
                    aria-label={`Persen termin ${i + 1}`}
                    inputMode="numeric"
                    suffix="%"
                    disableFloating
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-10 shrink-0 px-2"
                  disabled={percents.fields.length <= 2}
                  aria-label={`Hapus termin ${i + 1}`}
                  onClick={() => {
                    percents.remove(i);
                    sync(percents.fields.length - 1);
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
              {row && (
                <div className="flex flex-col gap-2 md:flex-row md:items-center">
                  <div
                    role="group"
                    aria-label={`Ditagih saat termin ${i + 1}`}
                    className="flex shrink-0 gap-1 rounded-lg bg-muted p-1"
                  >
                    <Choice
                      small
                      pressed={row.trigger === "date"}
                      onClick={() => form.setValue(`middle.${i - 1}.trigger`, "date", opts)}
                    >
                      Tanggal
                    </Choice>
                    {milestones.length > 0 && (
                      <Choice
                        small
                        pressed={row.trigger === "milestone_approved"}
                        onClick={() =>
                          form.setValue(`middle.${i - 1}.trigger`, "milestone_approved", opts)
                        }
                      >
                        Milestone
                      </Choice>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    {row.trigger === "milestone_approved" ? (
                      <FloatingSelect
                        control={form.control}
                        name={`middle.${i - 1}.milestone_id`}
                        label="Pilih milestone"
                        options={milestoneOptions}
                        disableFloating
                        testId={`middle-milestone-${i + 1}`}
                      />
                    ) : (
                      <FormDatePicker
                        control={form.control}
                        name={`middle.${i - 1}.due_on`}
                        placeholder="Pilih tanggal tagih"
                        testId={`middle-date-${i + 1}`}
                      />
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <Button
        type="button"
        variant="outline"
        className="min-h-10"
        disabled={percents.fields.length >= 12}
        onClick={() => {
          // A new term goes before Pelunasan.
          percents.insert(last, { value: "" });
          sync(percents.fields.length + 1);
        }}
      >
        <Plus />
        Tambah termin
      </Button>
    </div>
  );
}

function PerMilestoneFields({ form, milestones }: Omit<Props, "schemes">) {
  const amounts = useWatch({ control: form.control, name: "amounts" });
  return (
    <div className="space-y-2">
      {amounts.map((a, i) => (
        <FloatingInput
          key={a.milestone_id}
          control={form.control}
          name={`amounts.${i}.amount`}
          label={milestones.find((m) => m.id === a.milestone_id)?.title ?? "Milestone"}
          inputMode="numeric"
          prefix="Rp"
        />
      ))}
    </div>
  );
}

/** Scheme choice and the fields each scheme needs. */
export function SchemePicker({ form, milestones, schemes }: Props) {
  const scheme = useWatch({ control: form.control, name: "scheme" });
  const lumpAt = useWatch({ control: form.control, name: "lump_at" });
  const opts = { shouldDirty: true, shouldValidate: true } as const;
  const setScheme = (value: SetupScheme) => form.setValue("scheme", value, opts);
  const setLumpAt = (value: BillingSetupValues["lump_at"]) => form.setValue("lump_at", value, opts);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Skema pembayaran">
        {schemes.map((s) => (
          <Choice key={s} pressed={scheme === s} onClick={() => setScheme(s)}>
            {SCHEME_LABEL[s]}
          </Choice>
        ))}
      </div>
      {scheme === "dp_terms" && <DpTermsFields form={form} milestones={milestones} />}
      {scheme === "per_milestone" && <PerMilestoneFields form={form} milestones={milestones} />}
      {scheme === "lump_sum" && (
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Waktu pembayaran">
          <Choice pressed={lumpAt === "start"} onClick={() => setLumpAt("start")}>
            Di awal proyek
          </Choice>
          <Choice pressed={lumpAt === "end"} onClick={() => setLumpAt("end")}>
            Di akhir proyek
          </Choice>
        </div>
      )}
      {scheme === "retainer" && (
        <div className="grid gap-3 md:grid-cols-2">
          <FloatingInput
            control={form.control}
            name="retainer_amount"
            label="Nominal per bulan"
            inputMode="numeric"
            prefix="Rp"
          />
          <FloatingInput
            control={form.control}
            name="retainer_day"
            label="Tanggal tagih (1–28)"
            inputMode="numeric"
          />
        </div>
      )}
    </div>
  );
}
