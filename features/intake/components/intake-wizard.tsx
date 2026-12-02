"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  FloatingInput,
  FloatingSelect,
  FloatingTextarea,
  Form,
  FormDatePicker,
} from "@mono/ui";
import { ArrowLeft, ArrowRight, Loader2, Save, Send } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { toast } from "@/lib/toast";

import { intakeErrorCopy } from "../helpers/error-copy";
import { useSaveIntakeDraft, useSubmitIntake } from "../hooks/use-intake";
import {
  BUDGET_OPTIONS,
  INTAKE_STEPS,
  type IntakeFile,
  type IntakeFormValues,
  type IntakeLinkView,
  intakeFormSchema,
  OTHER_TYPE,
  toFormValues,
} from "../schema";
import { IntakeAttachmentsStep } from "./intake-attachments-step";
import { StepIndicator } from "./step-indicator";

const GRID = "grid grid-cols-1 gap-4 md:grid-cols-2";

const draftOf = ({ website: _website, ...values }: IntakeFormValues) => values;

/** The multi-step form. Invite links keep a draft on the server; public links do not. */
export function IntakeWizard({
  token,
  view,
  onSubmitted,
}: {
  token: string;
  view: IntakeLinkView;
  onSubmitted: () => void;
}) {
  const isInvite = view.kind === "invite";
  const steps = isInvite ? INTAKE_STEPS : INTAKE_STEPS.slice(0, 3);
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState<IntakeFile[]>(view.files);
  const save = useSaveIntakeDraft(token);
  const submit = useSubmitIntake(token);

  const form = useForm<IntakeFormValues>({
    resolver: zodResolver(intakeFormSchema),
    mode: "onChange",
    defaultValues: toFormValues(view.intake),
  });

  const typeOptions = [
    ...view.templates.map((t) => ({ label: t.name, value: t.id })),
    { label: "Lainnya", value: OTHER_TYPE },
  ];
  const last = step === steps.length - 1;

  /** Draft saves are best-effort: a failure (e.g. the rate limit) never traps the visitor. */
  const saveDraft = async (quiet: boolean) => {
    if (!isInvite) return;
    try {
      await save.mutateAsync(draftOf(form.getValues()));
      if (!quiet) toast.success("Draf tersimpan");
    } catch (error) {
      toast.error(intakeErrorCopy(error));
    }
  };

  const goTo = async (next: number) => {
    await saveDraft(true);
    setStep(next);
    window.scrollTo?.({ top: 0 });
  };

  const next = async () => {
    const ok = await form.trigger([...steps[step].fields]);
    if (ok) await goTo(step + 1);
  };

  const send = form.handleSubmit(
    async (values) => {
      try {
        await submit.mutateAsync(values);
        onSubmitted();
      } catch (error) {
        toast.error(intakeErrorCopy(error));
      }
    },
    (errors) => {
      const failed = steps.findIndex((s) =>
        s.fields.some((field) => (field as keyof IntakeFormValues) in errors)
      );
      if (failed >= 0) setStep(failed);
      toast.error("Lengkapi data yang masih kurang");
    }
  );

  const busy = save.isPending || submit.isPending;

  return (
    <div className="space-y-5 md:space-y-6">
      <StepIndicator titles={steps.map((s) => s.title)} current={step} />
      <section
        aria-label={steps[step].title}
        className="min-w-0 rounded-3xl border bg-card p-4 shadow-xs md:p-8"
      >
        <h2 className="mb-4 text-lg font-semibold md:mb-6 md:text-xl">{steps[step].title}</h2>
        <Form {...form}>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (last) void send(e);
              else void next();
            }}
            className="space-y-4"
          >
            {/* Honeypot: invisible to people, tempting to bots. */}
            <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Website
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  data-testid="intake-honeypot"
                  {...form.register("website")}
                />
              </label>
            </div>

            {step === 0 && (
              <>
                <FloatingInput
                  control={form.control}
                  name="company_name"
                  label="Nama perusahaan / instansi"
                />
                <div className={GRID}>
                  <FloatingInput control={form.control} name="contact_name" label="Nama Anda" />
                  <FloatingInput
                    control={form.control}
                    name="contact_title"
                    label="Jabatan (opsional)"
                  />
                  <FloatingInput
                    control={form.control}
                    name="contact_email"
                    label="Email"
                    type="email"
                    inputMode="email"
                  />
                  <FloatingInput
                    control={form.control}
                    name="contact_phone"
                    label="WhatsApp"
                    inputMode="tel"
                    placeholder="contoh: 0812 3456 7890"
                  />
                </div>
              </>
            )}
            {step === 1 && (
              <>
                <FloatingInput control={form.control} name="project_title" label="Judul project" />
                <FloatingSelect
                  control={form.control}
                  name="project_type"
                  label="Jenis project"
                  options={typeOptions}
                  testId="intake-project-type"
                />
                <FloatingTextarea
                  control={form.control}
                  name="goals"
                  label="Tujuan project"
                  maxChars={4000}
                  rows={4}
                />
                <FloatingTextarea
                  control={form.control}
                  name="scope"
                  label="Ruang lingkup / fitur utama"
                  maxChars={4000}
                  rows={4}
                />
                <FloatingTextarea
                  control={form.control}
                  name="target_users"
                  label="Pengguna sasaran (opsional)"
                  maxChars={2000}
                />
              </>
            )}
            {step === 2 && (
              <>
                <div className="space-y-4">
                  <FormDatePicker
                    control={form.control}
                    name="target_date"
                    label="Target selesai (opsional)"
                    disablePast
                    testId="intake-target-date"
                  />
                  <FloatingSelect
                    control={form.control}
                    name="budget_range"
                    label="Perkiraan anggaran (opsional)"
                    options={BUDGET_OPTIONS}
                    testId="intake-budget"
                  />
                </div>
                <FloatingTextarea
                  control={form.control}
                  name="references"
                  label="Referensi (opsional)"
                  maxChars={2000}
                  placeholder="Tautan aplikasi atau situs sejenis yang Anda sukai"
                />
              </>
            )}
            {step === 3 && isInvite && (
              <IntakeAttachmentsStep
                token={token}
                files={files}
                onCommitted={(f) => setFiles((prev) => [...prev, f])}
              />
            )}

            <div className="flex flex-col-reverse gap-3 border-t pt-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col-reverse gap-3 md:flex-row">
                {step > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    disabled={busy}
                    onClick={() => goTo(step - 1)}
                  >
                    <ArrowLeft />
                    Kembali
                  </Button>
                )}
                {isInvite && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11"
                    disabled={busy}
                    onClick={() => saveDraft(false)}
                  >
                    {save.isPending ? <Loader2 className="animate-spin" /> : <Save />}
                    Simpan draf
                  </Button>
                )}
              </div>
              {last ? (
                // `key`s keep Lanjut and Kirim as distinct DOM nodes: React would otherwise reuse
                // the button the visitor just clicked and flip it to type=submit mid-click,
                // which submits the form on the step change.
                <Button key="submit" type="submit" className="min-h-11" disabled={busy}>
                  {submit.isPending ? <Loader2 className="animate-spin" /> : <Send />}
                  Kirim
                </Button>
              ) : (
                <Button
                  key="next"
                  type="button"
                  className="min-h-11"
                  disabled={busy}
                  onClick={next}
                >
                  Lanjut
                  <ArrowRight />
                </Button>
              )}
            </div>
          </form>
        </Form>
      </section>
    </div>
  );
}
