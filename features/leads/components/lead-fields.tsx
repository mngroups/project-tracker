"use client";

import { Checkbox, FloatingInput, FloatingSelect } from "@mono/ui";
import { type UseFormReturn, useWatch } from "react-hook-form";

import { LEAD_PLATFORM_LABEL, LEAD_SOURCE_LABEL, SERVICE_OPTIONS } from "../helpers/labels";
import { LEAD_SOURCES, type LeadFormValues } from "../schema";

const SOURCE_OPTIONS = LEAD_SOURCES.map((value) => ({ value, label: LEAD_SOURCE_LABEL[value] }));
const PLATFORM_OPTIONS = [
  { value: "none", label: "Tidak ada" },
  { value: "omza", label: LEAD_PLATFORM_LABEL.omza },
  { value: "shopify", label: LEAD_PLATFORM_LABEL.shopify },
];

const CHIP =
  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border bg-card px-4 py-2 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/10";

/** The contact fields shared by the create and edit modals. */
export function LeadFields({ form }: { form: UseFormReturn<LeadFormValues> }) {
  const services = useWatch({ control: form.control, name: "services" });
  const toggle = (value: string, on: boolean) =>
    form.setValue("services", on ? [...services, value] : services.filter((s) => s !== value), {
      shouldDirty: true,
      shouldValidate: true,
    });
  return (
    <>
      <FloatingInput control={form.control} name="name" label="Nama *" />
      <FloatingInput control={form.control} name="business_name" label="Nama bisnis" />
      <FloatingInput control={form.control} name="whatsapp" label="WhatsApp" inputMode="tel" />
      <FloatingInput control={form.control} name="email" label="Email" type="email" />
      <FloatingSelect
        control={form.control}
        name="source"
        label="Sumber"
        options={SOURCE_OPTIONS}
      />
      <fieldset className="min-w-0 space-y-2">
        <legend className="px-1 text-sm text-muted-foreground">Layanan</legend>
        <div className="flex flex-wrap gap-2">
          {SERVICE_OPTIONS.map((o) => (
            <label key={o.value} className={CHIP}>
              <Checkbox
                checked={services.includes(o.value)}
                onCheckedChange={(c) => toggle(o.value, c === true)}
                className="size-5"
              />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
      <FloatingSelect
        control={form.control}
        name="platform"
        label="Platform"
        options={PLATFORM_OPTIONS}
      />
    </>
  );
}
