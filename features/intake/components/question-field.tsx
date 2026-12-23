"use client";

import {
  Checkbox,
  FloatingInput,
  FloatingSelect,
  FloatingTextarea,
  FormDatePicker,
  RadioGroup,
  RadioGroupItem,
} from "@mono/ui";
import { cn } from "@mono/utils";
import type { ReactNode } from "react";
import { type FieldValues, type UseFormReturn, useWatch } from "react-hook-form";

import { asString, asStrings, optionLabel, optionsOf } from "../helpers/form-spec";
import { OTHER_VALUE, type Question } from "../schema";
import { SlotPicker, type SlotsState } from "./slot-picker";

/** Tappable chip (>= 44px tall) shared by the checkbox and radio groups. */
const CHIP =
  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border bg-card px-4 py-2 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/10";

const RADIO_MAX = 6;

type Form = UseFormReturn<FieldValues>;

const label = (q: Question) => (q.required ? `${q.label} *` : q.label);

function Help({ id, children }: { id: string; children?: ReactNode }) {
  return children ? (
    <p id={`${id}-help`} className="mt-1 px-1 text-xs text-muted-foreground">
      {children}
    </p>
  ) : null;
}

function Group({ q, error, children }: { q: Question; error?: string; children: ReactNode }) {
  return (
    <fieldset
      className="min-w-0 space-y-2"
      aria-invalid={error ? true : undefined}
      aria-describedby={
        [q.help && `${q.id}-help`, error && `${q.id}-error`].filter(Boolean).join(" ") || undefined
      }
    >
      <legend className="mb-2 text-sm font-medium">{label(q)}</legend>
      {children}
      <Help id={q.id}>{q.help}</Help>
      {error && (
        <p id={`${q.id}-error`} role="alert" className="px-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function OtherInput({ form, q }: { form: Form; q: Question }) {
  return (
    <FloatingInput
      control={form.control}
      name={`${q.id}_other`}
      label={`Tulis pilihan Lainnya *`}
      maxLength={200}
    />
  );
}

function Chips({ form, q, error }: { form: Form; q: Question; error?: string }) {
  const value = asStrings(useWatch({ control: form.control, name: q.id }));
  const toggle = (v: string, on: boolean) =>
    form.setValue(q.id, on ? [...value, v] : value.filter((x) => x !== v), {
      shouldDirty: true,
    });
  return (
    <Group q={q} error={error}>
      <div className="flex flex-wrap gap-2">
        {optionsOf(q).map((o) => (
          <label key={o.value} className={CHIP}>
            <Checkbox
              checked={value.includes(o.value)}
              onCheckedChange={(c) => toggle(o.value, c === true)}
              className="size-5"
            />
            {o.label}
          </label>
        ))}
      </div>
      {value.includes(OTHER_VALUE) && <OtherInput form={form} q={q} />}
    </Group>
  );
}

function Single({ form, q, error }: { form: Form; q: Question; error?: string }) {
  const value = asString(useWatch({ control: form.control, name: q.id }));
  const options = optionsOf(q);
  if (options.length > RADIO_MAX) {
    return (
      <div className="min-w-0 space-y-2">
        <FloatingSelect control={form.control} name={q.id} label={label(q)} options={options} />
        {value === OTHER_VALUE && <OtherInput form={form} q={q} />}
        <Help id={q.id}>{q.help}</Help>
      </div>
    );
  }
  return (
    <Group q={q} error={error}>
      <RadioGroup
        value={value}
        onValueChange={(v) => form.setValue(q.id, v, { shouldDirty: true })}
        className="flex flex-wrap gap-2"
      >
        {options.map((o) => (
          <label key={o.value} className={CHIP}>
            <RadioGroupItem value={o.value} className="size-5" />
            {o.label}
          </label>
        ))}
      </RadioGroup>
      {value === OTHER_VALUE && <OtherInput form={form} q={q} />}
    </Group>
  );
}

function Assets({ form, q, error }: { form: Form; q: Question; error?: string }) {
  const value = (useWatch({ control: form.control, name: q.id }) ?? {}) as Record<
    string,
    { link?: string }
  >;
  const toggle = (key: string, on: boolean) => {
    const next = { ...value };
    if (on) next[key] = { link: "" };
    else delete next[key];
    form.setValue(q.id, next, { shouldDirty: true });
  };
  return (
    <Group q={q} error={error}>
      <ul className="space-y-3">
        {(q.options ?? []).map((o) => {
          const ticked = o.value in value;
          return (
            <li key={o.value} className="min-w-0 space-y-2">
              <label className={cn(CHIP, "rounded-xl")}>
                <Checkbox
                  checked={ticked}
                  onCheckedChange={(c) => toggle(o.value, c === true)}
                  className="size-5"
                />
                {o.label}
              </label>
              {ticked && (
                <FloatingInput
                  control={form.control}
                  name={`${q.id}.${o.value}.link`}
                  label={`Tautan ${o.label} (Drive, dll.) - opsional`}
                  inputMode="url"
                  maxLength={500}
                />
              )}
            </li>
          );
        })}
      </ul>
    </Group>
  );
}

function DateOrFlexible({ form, q, error }: { form: Form; q: Question; error?: string }) {
  const value = (useWatch({ control: form.control, name: q.id }) ?? {}) as {
    flexible?: boolean;
  };
  return (
    <Group q={q} error={error}>
      <label className={cn(CHIP, "w-fit")}>
        <Checkbox
          checked={value.flexible === true}
          onCheckedChange={(c) =>
            form.setValue(q.id, { ...value, flexible: c === true }, { shouldDirty: true })
          }
          className="size-5"
        />
        Fleksibel
      </label>
      {value.flexible !== true && (
        <FormDatePicker
          control={form.control}
          name={`${q.id}.date`}
          label="Tanggal target"
          disablePast
          testId={`intake-${q.id}-date`}
        />
      )}
    </Group>
  );
}

function Priority({
  form,
  q,
  source,
  error,
}: {
  form: Form;
  q: Question;
  source?: Question;
  error?: string;
}) {
  const chosen = asStrings(useWatch({ control: form.control, name: q.priority_of ?? "" }));
  const value = (useWatch({ control: form.control, name: q.id }) ?? {}) as Record<string, string>;
  if (chosen.length === 0) return null;
  return (
    <Group q={q} error={error}>
      <ul className="space-y-2">
        {chosen.map((c) => (
          <li
            key={c}
            className="flex min-w-0 flex-col gap-2 rounded-xl border p-3 md:flex-row md:items-center md:justify-between"
          >
            <span className="min-w-0 text-sm font-medium break-words">
              {source ? optionLabel(source, c) : c}
            </span>
            <RadioGroup
              aria-label={`Prioritas ${source ? optionLabel(source, c) : c}`}
              value={value[c] ?? ""}
              onValueChange={(v) =>
                form.setValue(q.id, { ...value, [c]: v }, { shouldDirty: true })
              }
              className="flex gap-2"
            >
              {(["wajib", "pelengkap"] as const).map((p) => (
                <label key={p} className={CHIP}>
                  <RadioGroupItem value={p} className="size-5" />
                  {p === "wajib" ? "Wajib" : "Pelengkap"}
                </label>
              ))}
            </RadioGroup>
          </li>
        ))}
      </ul>
    </Group>
  );
}

function Slot({
  form,
  q,
  error,
  slots,
}: {
  form: Form;
  q: Question;
  error?: string;
  slots: SlotsState;
}) {
  const value = asString(useWatch({ control: form.control, name: q.id }));
  return (
    <SlotPicker
      q={q}
      value={value}
      state={slots}
      error={error}
      onChange={(iso) => form.setValue(q.id, iso, { shouldDirty: true })}
    />
  );
}

/** Renders one question of the API's form spec; the type decides the control. */
export function QuestionField({
  form,
  q,
  all,
  error,
  slots = { loading: false },
}: {
  form: Form;
  q: Question;
  /** Every question of the form (the priority question labels its rows from its source). */
  all: Question[];
  error?: string;
  /** Calendar state for the `slot` question. */
  slots?: SlotsState;
}) {
  switch (q.type) {
    case "text":
    case "email":
    case "tel":
      return (
        <div className="min-w-0">
          <FloatingInput
            control={form.control}
            name={q.id}
            label={label(q)}
            type={q.type === "email" ? "email" : q.type === "tel" ? "tel" : "text"}
            inputMode={q.type === "email" ? "email" : q.type === "tel" ? "tel" : undefined}
            maxLength={q.max_length}
            aria-describedby={q.help ? `${q.id}-help` : undefined}
          />
          <Help id={q.id}>{q.help}</Help>
        </div>
      );
    case "textarea":
      return (
        <div className="min-w-0">
          <FloatingTextarea
            control={form.control}
            name={q.id}
            label={label(q)}
            maxChars={q.max_length}
            rows={4}
            aria-describedby={q.help ? `${q.id}-help` : undefined}
          />
          <Help id={q.id}>{q.help}</Help>
        </div>
      );
    case "single":
      return <Single form={form} q={q} error={error} />;
    case "multi":
      return <Chips form={form} q={q} error={error} />;
    case "checklist_assets":
      return <Assets form={form} q={q} error={error} />;
    case "date_or_flexible":
      return <DateOrFlexible form={form} q={q} error={error} />;
    case "slot":
      return <Slot form={form} q={q} error={error} slots={slots} />;
    case "priority_per_choice":
      return (
        <Priority
          form={form}
          q={q}
          source={all.find((x) => x.id === q.priority_of)}
          error={error}
        />
      );
  }
}
