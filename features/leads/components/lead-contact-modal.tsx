"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, Form } from "@mono/ui";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { useUpdateLead } from "../hooks/use-leads";
import { type LeadDetail, type LeadFormValues, leadFormSchema } from "../schema";
import { LeadFields } from "./lead-fields";

const valuesOf = (l: LeadDetail): LeadFormValues => ({
  name: l.name,
  business_name: l.business_name,
  whatsapp: l.whatsapp,
  email: l.email,
  source: l.source,
  services: l.services,
  platform: l.platform ?? "none",
  next_follow_up_on: l.next_follow_up_on ?? "",
});

/** Edits the contact fields of a lead. */
export function LeadContactModal({
  lead,
  open,
  onClose,
}: {
  lead: LeadDetail;
  open: boolean;
  onClose: () => void;
}) {
  const update = useUpdateLead(lead.id);
  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    mode: "onChange",
    defaultValues: valuesOf(lead),
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset only when the modal opens
  useEffect(() => {
    if (open) form.reset(valuesOf(lead));
  }, [open]);

  const submit = form.handleSubmit((v) =>
    update.mutate(
      {
        name: v.name,
        business_name: v.business_name,
        whatsapp: v.whatsapp,
        email: v.email,
        source: v.source,
        services: v.services,
        platform: v.platform === "none" ? null : v.platform,
      },
      { onSuccess: onClose }
    )
  );

  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="Ubah kontak"
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={update.isPending}
      testId="lead-contact-modal"
    >
      <Form {...form}>
        <form onSubmit={submit} className="space-y-4">
          <LeadFields form={form} />
        </form>
      </Form>
    </DynamicModal>
  );
}
