"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Checkbox,
  DynamicModal,
  FloatingInput,
  FloatingSelect,
  Form,
  FormDatePicker,
} from "@mono/ui";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";

import { LEAD_PLATFORM_LABEL, LEAD_SOURCE_LABEL, SERVICE_OPTIONS } from "../helpers/labels";
import { useCreateLead } from "../hooks/use-leads";
import { LEAD_SOURCES, type LeadFormValues, leadFormSchema } from "../schema";

const EMPTY: LeadFormValues = {
  name: "",
  business_name: "",
  whatsapp: "",
  email: "",
  source: "whatsapp",
  services: [],
  platform: "none",
  next_follow_up_on: "",
};

const SOURCE_OPTIONS = LEAD_SOURCES.map((value) => ({ value, label: LEAD_SOURCE_LABEL[value] }));
const PLATFORM_OPTIONS = [
  { value: "none", label: "Tidak ada" },
  { value: "omza", label: LEAD_PLATFORM_LABEL.omza },
  { value: "shopify", label: LEAD_PLATFORM_LABEL.shopify },
];

const CHIP =
  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border bg-card px-4 py-2 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/10";

/** Creates a lead, then opens its detail page. */
export function LeadFormModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const create = useCreateLead();
  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const services = useWatch({ control: form.control, name: "services" });
  const close = () => {
    form.reset(EMPTY);
    onClose();
  };
  const toggle = (value: string, on: boolean) =>
    form.setValue("services", on ? [...services, value] : services.filter((s) => s !== value), {
      shouldDirty: true,
    });

  const submit = form.handleSubmit((v) =>
    create.mutate(
      {
        name: v.name,
        business_name: v.business_name,
        whatsapp: v.whatsapp,
        email: v.email,
        source: v.source,
        services: v.services,
        platform: v.platform === "none" ? null : v.platform,
        next_follow_up_on: v.next_follow_up_on || null,
      },
      {
        onSuccess: (lead) => {
          close();
          router.push(`/calon-client/${lead.id}`);
        },
      }
    )
  );

  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && close()}
      title="Tambah calon client"
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={create.isPending}
      testId="lead-form-modal"
    >
      <Form {...form}>
        <form onSubmit={submit} className="space-y-4">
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
          <FormDatePicker
            control={form.control}
            name="next_follow_up_on"
            label="Follow up berikutnya"
            testId="lead-follow-up"
          />
        </form>
      </Form>
    </DynamicModal>
  );
}
