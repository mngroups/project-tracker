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
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { useProjectTemplates } from "@/features/projects/hooks/use-projects";
import { NO_TEMPLATE } from "@/features/projects/schema";

import type { ApproveBody } from "../actions/intakes.actions";
import { useApproveIntake } from "../hooks/use-intakes";
import {
  type ApproveFormValues,
  type ApproveResult,
  approveFormSchema,
  type IntakeDetail,
} from "../schema";

export const PUBLIC_EMAIL_HINT = "Pastikan email ini benar sebelum membuat akun";

/** Empty fields are left out so the API applies its own defaults. */
export function toApproveBody(values: ApproveFormValues): ApproveBody {
  return {
    code: values.code,
    name: values.name,
    create_client_account: values.create_client_account,
    ...(values.template_id !== NO_TEMPLATE && { template_id: values.template_id }),
    ...(values.pm_name && { pm_name: values.pm_name }),
    ...(values.pm_email && { pm_email: values.pm_email }),
    ...(values.pm_phone && { pm_phone: values.pm_phone }),
    ...(values.start_date && { start_date: values.start_date }),
    ...(values.target_date && { target_date: values.target_date }),
  };
}

export function ApproveIntakeModal({
  intake,
  open,
  onClose,
  onApproved,
}: {
  intake: IntakeDetail;
  open: boolean;
  onClose: () => void;
  onApproved: (result: ApproveResult) => void;
}) {
  const approve = useApproveIntake(intake.id);
  const templates = useProjectTemplates(open);
  const isPublic = intake.link_kind === "public";

  // Defaults: the project name from the title, the template from the suggestion, and the
  // client account ON unless the prospect typed the email on the public link themselves.
  const initial = (): ApproveFormValues => ({
    code: "",
    name: intake.project_title,
    template_id: NO_TEMPLATE,
    pm_name: "",
    pm_email: "",
    pm_phone: "",
    start_date: "",
    target_date: "",
    create_client_account: !isPublic,
  });
  const form = useForm<ApproveFormValues>({
    resolver: zodResolver(approveFormSchema),
    mode: "onChange",
    defaultValues: initial(),
  });

  // The template is preselected from the API's suggestion once the list is in, unless the PM
  // already chose one.
  const suggested = intake.suggested_template_id;
  const hasTemplate = suggested
    ? (templates.data?.some((t) => t.id === suggested) ?? false)
    : false;
  useEffect(() => {
    if (open && suggested && hasTemplate && !form.formState.dirtyFields.template_id) {
      form.setValue("template_id", suggested);
    }
  }, [open, hasTemplate, suggested, form]);

  const close = () => {
    form.reset(initial());
    onClose();
  };
  // mutateAsync, not mutate's per-call onSuccess: approving flips the intake out of
  // "submitted", which unmounts this modal before a per-call callback would run.
  const submit = form.handleSubmit(async (values) => {
    try {
      const result = await approve.mutateAsync(toApproveBody(values));
      close();
      onApproved(result);
      // The temporary password now lives only in the parent's result state, not the mutation cache.
      approve.reset();
    } catch {
      // The hook already toasted the failure; the modal stays open for a retry.
    }
  });
  const createAccount = form.watch("create_client_account");

  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && close()}
      title="Setujui calon project"
      description="Project baru dibuat dari jawaban klien."
      confirmLabel="Setujui"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={approve.isPending}
      testId="approve-intake-modal"
    >
      <Form {...form}>
        <form onSubmit={submit} className="space-y-4">
          <FloatingInput
            control={form.control}
            name="code"
            label="Kode"
            placeholder="contoh: PRO-01"
          />
          <FloatingInput control={form.control} name="name" label="Nama project" />
          <FloatingSelect
            control={form.control}
            name="template_id"
            label="Template milestone"
            options={[
              { label: "Tanpa template", value: NO_TEMPLATE },
              ...(templates.data ?? []).map((t) => ({ label: t.name, value: t.id })),
            ]}
            loading={templates.isLoading}
            testId="approve-template"
          />
          <FloatingInput control={form.control} name="pm_name" label="Nama PM" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FloatingInput control={form.control} name="pm_email" label="Email PM" type="email" />
            <FloatingInput
              control={form.control}
              name="pm_phone"
              label="WhatsApp PM"
              inputMode="tel"
            />
            <FormDatePicker
              control={form.control}
              name="start_date"
              label="Tanggal mulai"
              testId="approve-start-date"
            />
            <FormDatePicker
              control={form.control}
              name="target_date"
              label="Tanggal target"
              testId="approve-target-date"
            />
          </div>
          <div className="space-y-1 rounded-xl border bg-muted/30 p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <Checkbox
                checked={createAccount}
                onCheckedChange={(v) =>
                  form.setValue("create_client_account", v === true, { shouldDirty: true })
                }
                className="mt-0.5 size-5"
                data-testid="approve-create-account"
              />
              <span className="min-w-0 text-sm">
                Buat akun klien untuk{" "}
                <strong className="font-semibold break-all">{intake.contact_email}</strong>
              </span>
            </label>
            {isPublic && (
              <p className="pl-8 text-xs text-muted-foreground" data-testid="approve-email-hint">
                {PUBLIC_EMAIL_HINT}
              </p>
            )}
          </div>
        </form>
      </Form>
    </DynamicModal>
  );
}
