"use client";

import { Button, Form } from "@mono/ui";
import { ArrowLeft, ArrowRight, Loader2, Save, Send } from "lucide-react";
import { useState } from "react";
import { type FieldValues, useForm } from "react-hook-form";

import { toast } from "@/lib/toast";

import { intakeErrorCopy } from "../helpers/error-copy";
import {
  cleanAnswers,
  questionError,
  remainingMinutes,
  stepErrors,
  visibleQuestions,
} from "../helpers/form-spec";
import { useSaveIntakeDraft, useSubmitIntake } from "../hooks/use-intake";
import type { Answers, IntakeFile, IntakeLinkView, Question } from "../schema";
import { IntakeAttachmentsStep } from "./intake-attachments-step";
import { QuestionField } from "./question-field";
import { StepIndicator } from "./step-indicator";

/** Text-like answers start as "" and multi answers as [], so inputs are controlled from the start. */
function withDefaults(questions: Question[], answers: Answers): FieldValues {
  const out: FieldValues = {};
  for (const q of questions) {
    if (q.type === "multi") out[q.id] = [];
    else if (q.type === "checklist_assets") out[q.id] = {};
    else if (q.type !== "date_or_flexible" && q.type !== "priority_per_choice") out[q.id] = "";
    if (q.allow_other) out[`${q.id}_other`] = "";
  }
  return { ...out, ...answers };
}

/** The spec-driven multi-step form. Invite links keep a draft on the server; public links do not. */
export function IntakeWizard({
  token,
  view,
  onSubmitted,
}: {
  token: string;
  view: IntakeLinkView;
  onSubmitted: (answers: Answers) => void;
}) {
  const isInvite = view.kind === "invite";
  const spec = view.form;
  const steps = spec.steps;
  const allQuestions = steps.flatMap((s) => s.questions);
  const [stepIndex, setStep] = useState(0);
  const [files, setFiles] = useState<IntakeFile[]>(view.files);
  // Honeypot: real people never see it.
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useSaveIntakeDraft(token);
  const submit = useSubmitIntake(token);

  const form = useForm<FieldValues>({
    mode: "onChange",
    defaultValues: withDefaults(allQuestions, view.answers),
  });
  const answers: Answers = form.watch();
  const step = steps[stepIndex];
  const last = stepIndex === steps.length - 1;

  /** Draft saves are best-effort: a failure (e.g. the rate limit) never traps the visitor. */
  const saveDraft = async (quiet: boolean) => {
    if (!isInvite) return;
    try {
      await save.mutateAsync(form.getValues());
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

  const show = (found: Record<string, string>) => {
    setErrors(found);
    for (const [id, message] of Object.entries(found)) form.setError(id, { message });
  };

  const next = async () => {
    const found = stepErrors(step, form.getValues());
    if (Object.keys(found).length > 0) {
      show(found);
      return;
    }
    setErrors({});
    await goTo(stepIndex + 1);
  };

  const send = async () => {
    const values = form.getValues();
    // Earlier steps were validated on the way here; only the last one is left to check.
    const found = stepErrors(step, values);
    if (Object.keys(found).length > 0) {
      show(found);
      return;
    }
    try {
      const cleaned = cleanAnswers(spec, values);
      await submit.mutateAsync({ answers: cleaned, website });
      onSubmitted(cleaned);
    } catch (error) {
      toast.error(intakeErrorCopy(error));
    }
  };

  const busy = save.isPending || submit.isPending;
  // An error stays until the answer is fixed, then vanishes without waiting for "Lanjut".
  const errorOf = (id: string) => {
    const q = allQuestions.find((x) => x.id === id);
    return errors[id] && q ? questionError(q, answers) : "";
  };

  return (
    <div className="space-y-5 md:space-y-6">
      <StepIndicator titles={steps.map((s) => s.title)} current={stepIndex} />
      <p className="text-sm text-muted-foreground" data-testid="intake-eta">
        Sekitar {remainingMinutes(spec, stepIndex)} menit lagi
      </p>
      <section
        aria-label={step.title}
        className="min-w-0 rounded-3xl border bg-card p-4 shadow-xs md:p-8"
      >
        <h2 className="text-lg font-semibold md:text-xl">{step.title}</h2>
        {step.description && (
          <p className="mt-1 text-sm text-muted-foreground">{step.description}</p>
        )}
        <Form {...form}>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (last) void send();
              else void next();
            }}
            className="mt-4 space-y-5 md:mt-6"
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
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </label>
            </div>

            {visibleQuestions(step, answers).map((q) => (
              <QuestionField
                key={q.id}
                form={form}
                q={q}
                all={allQuestions}
                error={errorOf(q.id)}
              />
            ))}
            {step.id === "assets" && isInvite && (
              <div className="space-y-2 border-t pt-4">
                <h3 className="text-sm font-medium">Unggah berkas</h3>
                <IntakeAttachmentsStep
                  token={token}
                  files={files}
                  onCommitted={(f) => setFiles((prev) => [...prev, f])}
                />
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 border-t pt-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col-reverse gap-3 md:flex-row">
                {stepIndex > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    disabled={busy}
                    onClick={() => goTo(stepIndex - 1)}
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
