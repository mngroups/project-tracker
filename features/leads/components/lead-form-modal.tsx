"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, Form, FormDatePicker } from "@mono/ui";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import { useCreateLead } from "../hooks/use-leads";
import { type LeadFormValues, leadFormSchema } from "../schema";
import { LeadFields } from "./lead-fields";

export const EMPTY_LEAD_FORM: LeadFormValues = {
  name: "",
  business_name: "",
  whatsapp: "",
  email: "",
  source: "whatsapp",
  services: [],
  platform: "none",
  next_follow_up_on: "",
};

/** Creates a lead, then opens its detail page. */
export function LeadFormModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const create = useCreateLead();
  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    mode: "onChange",
    defaultValues: EMPTY_LEAD_FORM,
  });
  const close = () => {
    form.reset(EMPTY_LEAD_FORM);
    onClose();
  };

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
          <LeadFields form={form} />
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
