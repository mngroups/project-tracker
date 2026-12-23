"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingTextarea, Form } from "@mono/ui";
import { useForm } from "react-hook-form";
import { z } from "zod";

const schema = z.object({
  reason: z.string().trim().min(1, "Wajib diisi").max(500, "Maksimal 500 karakter"),
});
type Values = z.infer<typeof schema>;

/** Marking a lead Batal needs a reason. */
export function LostReasonModal({
  open,
  loading,
  onClose,
  onConfirm,
}: {
  open: boolean;
  loading: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: { reason: "" },
  });
  const close = () => {
    form.reset({ reason: "" });
    onClose();
  };
  const submit = form.handleSubmit((v) => onConfirm(v.reason));
  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && close()}
      title="Tandai batal?"
      description="Alasan disimpan di riwayat calon client."
      variant="danger"
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={loading}
      testId="lost-reason-modal"
    >
      <Form {...form}>
        <form onSubmit={submit}>
          <FloatingTextarea
            control={form.control}
            name="reason"
            label="Alasan batal"
            maxChars={500}
            rows={4}
          />
        </form>
      </Form>
    </DynamicModal>
  );
}
