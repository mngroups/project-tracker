"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useModalToggle } from "@mono/hooks/next";
import {
  Checkbox,
  DynamicModal,
  FloatingInput,
  FloatingTextarea,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  Switch,
} from "@mono/ui";
import { useEffect, useRef } from "react";
import { type UseFormReturn, useForm, useWatch } from "react-hook-form";
import { formatRupiah, parseRupiahInput } from "../helpers/money";
import {
  type BillingSetupValues,
  billingSetupSchema,
  DEFAULT_SETUP,
  SETUP_SCHEMES,
  type SetupScheme,
  setupFromBilling,
  toSetupRequests,
} from "../helpers/setup";
import { useBillingSetup } from "../hooks/use-billing";
import type { ProjectBilling } from "../schema";
import { SchemePicker } from "./scheme-picker";
import { TermPreview } from "./term-preview";

type Milestone = { id: string; title: string };

export const useBillingSetupForm = (defaults: BillingSetupValues = DEFAULT_SETUP) =>
  useForm<BillingSetupValues>({
    resolver: zodResolver(billingSetupSchema),
    mode: "onChange",
    defaultValues: defaults,
  });

/** Contract, tax, client billing data and the scheme. Renders inside a parent `<form>`. */
export function BillingSetupFields({
  form,
  milestones,
  schemes,
}: {
  form: UseFormReturn<BillingSetupValues>;
  milestones: readonly Milestone[];
  schemes: readonly SetupScheme[];
}) {
  const values = useWatch({ control: form.control }) as BillingSetupValues;
  return (
    <Form {...form}>
      <div className="space-y-4">
        <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
          <FloatingInput
            control={form.control}
            name="contract_value"
            label={values.scheme === "retainer" ? "Nilai kontrak (opsional)" : "Nilai kontrak"}
            inputMode="numeric"
            prefix="Rp"
          />
          <FormField
            control={form.control}
            name="ppn_enabled"
            render={({ field }) => (
              <FormItem className="flex min-h-10 items-center gap-3">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(v === true)}
                    className="size-5"
                  />
                </FormControl>
                <FormLabel className="!mt-0">PPN 11%</FormLabel>
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="pph23_enabled"
          render={({ field }) => (
            <FormItem className="flex min-h-10 items-center gap-3">
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
              <FormLabel className="!mt-0">PPh 23 dipotong klien (2% × subtotal)</FormLabel>
            </FormItem>
          )}
        />
        {values.billed > 0 && (
          <p role="note" className="rounded-xl border bg-muted/40 p-3 text-sm">
            Sudah ditagih {formatRupiah(values.billed)}. Skema baru membagi sisa{" "}
            {formatRupiah((parseRupiahInput(values.contract_value) ?? 0) - values.billed)}.
          </p>
        )}
        <SchemePicker form={form} milestones={milestones} schemes={schemes} />
        <TermPreview values={values} milestones={milestones} />
        <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-semibold">Data penagihan klien</legend>
          <FloatingInput control={form.control} name="billing_name" label="Nama di invoice" />
          <FloatingTextarea control={form.control} name="billing_address" label="Alamat" />
          <div className="grid gap-3 md:grid-cols-2">
            <FloatingInput control={form.control} name="billing_npwp" label="NPWP" />
            <FloatingInput
              control={form.control}
              name="billing_email"
              label="Email tagihan"
              type="email"
            />
          </div>
        </fieldset>
      </div>
    </Form>
  );
}

export const BILLING_SETUP_MODAL = "billing-setup";

/** "Atur pembayaran" / "Ubah skema" from the Pembayaran tab: every scheme, per milestone too. */
export function BillingSetupModal({
  projectId,
  milestones,
  billing,
}: {
  projectId: string;
  milestones: readonly Milestone[];
  billing: ProjectBilling;
}) {
  const [open, setOpen] = useModalToggle(BILLING_SETUP_MODAL);
  const setup = useBillingSetup();
  const form = useBillingSetupForm();
  const schemes =
    milestones.length > 0 ? SETUP_SCHEMES : SETUP_SCHEMES.filter((s) => s !== "per_milestone");

  // Reset only on the closed -> open transition: a refetch must not wipe edits.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open && !wasOpen.current) form.reset(setupFromBilling(billing, milestones));
    wasOpen.current = open;
  }, [open, form, billing, milestones]);

  const submit = form.handleSubmit((values) =>
    setup.mutate({ projectId, ...toSetupRequests(values) }, { onSuccess: () => setOpen(false) })
  );

  return (
    <DynamicModal
      open={open}
      onOpenChange={() => setOpen(false)}
      title="Skema pembayaran"
      description="Termin yang belum ditagih diganti sesuai skema baru."
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={setup.isPending}
      testId="billing-setup-modal"
    >
      <form onSubmit={submit}>
        <BillingSetupFields form={form} milestones={milestones} schemes={schemes} />
      </form>
    </DynamicModal>
  );
}
