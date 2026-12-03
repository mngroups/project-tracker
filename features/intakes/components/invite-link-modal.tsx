"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingInput, Form } from "@mono/ui";
import { useForm } from "react-hook-form";

import { useCreateInviteLink } from "../hooks/use-intakes";
import { type CreatedLink, type InviteFormValues, inviteFormSchema } from "../schema";
import { IntakeLinkResult } from "./intake-link-result";
import { DoneButton } from "./share-actions";

const EMPTY: InviteFormValues = {
  label: "",
  company_name: "",
  contact_name: "",
  contact_email: "",
};

/** Creates an invite link (with a prefilled draft); the result step shows the URL once. */
export function InviteLinkModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateInviteLink();
  const form = useForm<InviteFormValues>({
    resolver: zodResolver(inviteFormSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const created: CreatedLink | undefined = create.data;

  const close = () => {
    form.reset(EMPTY);
    create.reset();
    onClose();
  };
  const submit = form.handleSubmit((values) => create.mutate(values));
  const { isValid, isDirty } = form.formState;

  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && close()}
      title={created ? "Link undangan siap" : "Buat link undangan"}
      description={
        created
          ? undefined
          : "Klien membuka link ini untuk mengisi formulir dengan data yang sudah terisi, dan drafnya tersimpan."
      }
      confirmLabel="Buat link"
      cancelLabel="Batal"
      footer={created ? <DoneButton onClick={close} /> : undefined}
      onConfirm={submit}
      confirmDisabled={!(isValid && isDirty)}
      loading={create.isPending}
      testId="invite-link-modal"
    >
      {created ? (
        <IntakeLinkResult token={created.token} kind="invite" />
      ) : (
        <Form {...form}>
          <form onSubmit={submit} className="space-y-4">
            <FloatingInput
              control={form.control}
              name="label"
              label="Label (mis. nama klien atau agensi)"
            />
            <FloatingInput
              control={form.control}
              name="company_name"
              label="Perusahaan (opsional)"
            />
            <FloatingInput
              control={form.control}
              name="contact_name"
              label="Nama kontak (opsional)"
            />
            <FloatingInput
              control={form.control}
              name="contact_email"
              label="Email kontak (opsional)"
              type="email"
            />
          </form>
        </Form>
      )}
    </DynamicModal>
  );
}
