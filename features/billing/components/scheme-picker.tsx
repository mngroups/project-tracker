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
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn("min-h-10", pressed && "border-primary bg-primary/10 text-primary")}
    >
      {children}
    </Button>
  );
}

function DpTermsFields({ form, milestones }: Omit<Props, "schemes">) {
  const percents = useFieldArray({ control: form.control, name: "percents" });
  const middle = useWatch({ control: form.control, name: "middle" });
  const sync = (count: number) =>
    form.setValue("middle", resizeMiddle(form.getValues("middle"), count), {
      shouldValidate: true,
      shouldDirty: true,
    });
  const triggerOptions = [
    { label: "Tanggal", value: "date" },
    ...(milestones.length > 0
      ? [{ label: "Milestone disetujui", value: "milestone_approved" }]
      : []),
  ];
  const milestoneOptions = milestones.map((m) => ({ label: m.title, value: m.id }));
  const last = percents.fields.length - 1;

  return (
    <div className="space-y-3">
      {percents.fields.map((field, i) => (
        <div key={field.id} className="space-y-2 rounded-xl border p-3">
          <div className="flex items-start gap-2">
            <p className="min-w-0 flex-1 pt-2 text-sm font-medium">
              {i === 0 ? "DP" : i === last ? "Pelunasan" : `Termin ${i + 1}`}
            </p>
            <div className="w-28">
              <FloatingInput
                control={form.control}
                name={`percents.${i}.value`}
                label="Persen"
                aria-label={`Persen termin ${i + 1}`}
                inputMode="numeric"
                suffix="%"
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              className="min-h-10"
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
          {i > 0 && i < last && middle[i - 1] && (
            <div className="grid gap-2 md:grid-cols-2">
              <FloatingSelect
                control={form.control}
                name={`middle.${i - 1}.trigger`}
                label="Ditagih saat"
                options={triggerOptions}
                testId={`middle-trigger-${i + 1}`}
              />
              {middle[i - 1]?.trigger === "milestone_approved" ? (
                <FloatingSelect
                  control={form.control}
                  name={`middle.${i - 1}.milestone_id`}
                  label="Milestone"
                  options={milestoneOptions}
                  testId={`middle-milestone-${i + 1}`}
                />
              ) : (
                <FormDatePicker
                  control={form.control}
                  name={`middle.${i - 1}.due_on`}
                  label="Tanggal tagih"
                  testId={`middle-date-${i + 1}`}
                />
              )}
            </div>
          )}
        </div>
      ))}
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
      <div className="flex flex-wrap gap-2" role="group" aria-label="Skema pembayaran">
        {schemes.map((s) => (
          <Choice key={s} pressed={scheme === s} onClick={() => setScheme(s)}>
            {SCHEME_LABEL[s]}
          </Choice>
        ))}
      </div>
      {scheme === "dp_terms" && <DpTermsFields form={form} milestones={milestones} />}
      {scheme === "per_milestone" && <PerMilestoneFields form={form} milestones={milestones} />}
      {scheme === "lump_sum" && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Waktu pembayaran">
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
