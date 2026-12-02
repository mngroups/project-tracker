"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingTextarea, Form } from "@mono/ui";
import { useForm } from "react-hook-form";

import { useRejectIntake } from "../hooks/use-intakes";
import { type RejectFormValues, rejectFormSchema } from "../schema";

export function RejectIntakeModal({
  intakeId,
  company,
  open,
  onClose,
}: {
  intakeId: string;
  company: string;
  open: boolean;
  onClose: () => void;
}) {
  const reject = useRejectIntake(intakeId);
  const form = useForm<RejectFormValues>({
    resolver: zodResolver(rejectFormSchema),
    mode: "onChange",
    defaultValues: { reason: "" },
  });
  const close = () => {
    form.reset({ reason: "" });
    onClose();
  };
  const submit = form.handleSubmit((values) => reject.mutate(values.reason, { onSuccess: close }));

  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && close()}
      title="Tolak calon project?"
      description={`${company || "Calon project ini"} akan ditandai ditolak. Alasan disimpan untuk tim.`}
      variant="danger"
      confirmLabel="Tolak"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={reject.isPending}
      testId="reject-intake-modal"
    >
      <Form {...form}>
        <form onSubmit={submit}>
          <FloatingTextarea
            control={form.control}
            name="reason"
            label="Alasan penolakan"
            maxChars={1000}
            rows={4}
          />
        </form>
      </Form>
    </DynamicModal>
  );
}
