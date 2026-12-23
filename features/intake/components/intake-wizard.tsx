"use client";

import { ApiError } from "@mono/auth";
import { Button, Form } from "@mono/ui";
import { ArrowLeft, ArrowRight, Loader2, Save, Send } from "lucide-react";
import { useState } from "react";
import { type FieldValues, useForm } from "react-hook-form";

import { toast } from "@/lib/toast";

import { intakeErrorCopy } from "../helpers/error-copy";
import {
  cleanAnswers,
  firstInvalidStep,
  isVisible,
  questionError,
  remainingMinutes,
  type ServerFieldError,
  serverFieldErrors,
  stepErrors,
  visibleQuestions,
} from "../helpers/form-spec";
import { useIntakeSlots, useSaveIntakeDraft, useSubmitIntake } from "../hooks/use-intake";
import {
  type Answers,
  type IntakeFile,
  type IntakeLinkView,
  type Question,
  SLOT_ID,
} from "../schema";
import { IntakeAttachmentsStep } from "./intake-attachments-step";
import { QuestionField } from "./question-field";
import { StepIndicator } from "./step-indicator";

/** What the visitor typed for a question; a server error is shown until this changes. */
const SLOT_OFF_NOTICE =
  "Jadwal otomatis sedang tidak tersedia, pilih hari dan waktu yang Anda inginkan";

const snapshotOf = (id: string, values: Answers) =>
  JSON.stringify([values[id], values[`${id}_other`]]);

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
  const [serverErrors, setServerErrors] = useState<
    Record<string, { message: string; snapshot: string }>
  >({});
  const hasSlot = allQuestions.some((q) => q.type === "slot");
  const slotQuery = useIntakeSlots(token, hasSlot);
  // While loading the picker (and its skeleton) shows; after a failure or `available: false`
  // the day/time preferences take over.
  // Backstop: once a submit with a slot was refused (422), the picker stays off for this session.
  const [slotBroken, setSlotBroken] = useState(false);
  const slotsOn =
    hasSlot &&
    !slotBroken &&
    (slotQuery.isPending ||
      (slotQuery.data?.available === true && slotQuery.data.slots.length > 0));
  const [slotNotice, setSlotNotice] = useState("");
  const save = useSaveIntakeDraft(token);
  const submit = useSubmitIntake(token);

  const form = useForm<FieldValues>({
    mode: "onChange",
    defaultValues: withDefaults(allQuestions, view.answers),
  });
  const answers: Answers = form.watch();
  const step = steps[stepIndex];
  const last = stepIndex === steps.length - 1;

  const show = (found: Record<string, string>) => {
    setErrors(found);
    for (const [id, message] of Object.entries(found)) form.setError(id, { message });
  };

  /** Asset links must be http(s) before any draft save, or the API would reject the draft. */
  const badAssetLinks = () => {
    const values = form.getValues();
    const bad = allQuestions.filter(
      (q) =>
        q.type === "checklist_assets" &&
        isVisible(q, values, slotsOn) &&
        questionError(q, values, slotsOn)
    );
    if (bad.length === 0) return false;
    show(Object.fromEntries(bad.map((q) => [q.id, questionError(q, values, slotsOn)])));
    const at = steps.findIndex((s) => s.questions.some((q) => q.id === bad[0].id));
    setStep(at);
    toast.error("Perbaiki tautan yang tidak valid");
    return true;
  };

  /** Draft saves are best-effort: a failure (e.g. the rate limit) never traps the visitor. */
  const saveDraft = async (quiet: boolean): Promise<boolean> => {
    if (!isInvite) return true;
    if (badAssetLinks()) return false;
    try {
      await save.mutateAsync(form.getValues());
      if (!quiet) toast.success("Draf tersimpan");
    } catch (error) {
      toast.error(intakeErrorCopy(error));
    }
    return true;
  };

  const goTo = async (next: number) => {
    if (!(await saveDraft(true))) return;
    setStep(next);
    window.scrollTo?.({ top: 0 });
  };

  const next = async () => {
    const found = stepErrors(step, form.getValues(), slotsOn);
    if (Object.keys(found).length > 0) {
      show(found);
      return;
    }
    setErrors({});
    await goTo(stepIndex + 1);
  };

  /** Shows the API's per-field messages and jumps to the first step that has one. */
  const showServerErrors = (fields: ServerFieldError[]) => {
    const values = form.getValues();
    const found: Record<string, { message: string; snapshot: string }> = {};
    for (const f of fields) {
      found[f.id] = { message: f.message, snapshot: snapshotOf(f.id, values) };
      form.setError(f.assetKey ? `${f.id}.${f.assetKey}.link` : f.id, { message: f.message });
    }
    setServerErrors(found);
    const at = steps.findIndex((s) => s.questions.some((q) => q.id in found));
    setStep(at);
    window.scrollTo?.({ top: 0 });
    toast.error(fields[0].message);
  };

  /** The slot went to someone else: keep every other answer, ask for a new pick. */
  const retakeSlot = (message: string) => {
    form.setValue(SLOT_ID, "", { shouldDirty: true });
    setSlotNotice(message);
    const at = steps.findIndex((s) => s.questions.some((q) => q.id === SLOT_ID));
    setStep(at);
    void slotQuery.refetch();
  };

  /** The API cannot use the slot (e.g. 422 "Pilih hari dan waktu"): fall back to day/time, never block. */
  const dropSlot = () => {
    setSlotBroken(true);
    form.setValue(SLOT_ID, "", { shouldDirty: true });
    setSlotNotice(SLOT_OFF_NOTICE);
    const at = steps.findIndex((s) => s.questions.some((q) => q.id === SLOT_ID));
    setStep(Math.max(at, 0));
    window.scrollTo?.({ top: 0 });
    void slotQuery.refetch();
  };

  const send = async () => {
    const values = form.getValues();
    const failed = firstInvalidStep(spec, values, slotsOn);
    /* v8 ignore next 5 -- @preserve defensive: every earlier step is validated on Lanjut */
    if (failed >= 0) {
      show(stepErrors(steps[failed], values, slotsOn));
      setStep(failed);
      return;
    }
    let sentSlot = false;
    try {
      const cleaned = cleanAnswers(spec, values, slotsOn);
      sentSlot = Boolean(cleaned[SLOT_ID]);
      await submit.mutateAsync({ answers: cleaned, website, formVersion: view.form_version });
      onSubmitted(cleaned);
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 409 &&
        error.message.includes("baru saja terisi")
      ) {
        retakeSlot(error.message);
        return;
      }
      const fields = serverFieldErrors(
        error,
        allQuestions.map((q) => q.id)
      );
      const slotRelated = new Set([
        SLOT_ID,
        ...allQuestions.filter((q) => q.required_unless === SLOT_ID).map((q) => q.id),
      ]);
      const others = fields.filter((f) => !slotRelated.has(f.id));
      if (sentSlot && error instanceof ApiError && error.status === 422 && others.length === 0) {
        dropSlot();
        return;
      }
      if (others.length > 0) showServerErrors(others);
      else toast.error(intakeErrorCopy(error));
    }
  };

  const busy = save.isPending || submit.isPending;
  // An error stays until the answer is fixed, then vanishes without waiting for "Lanjut".
  const errorOf = (id: string) => {
    const q = allQuestions.find((x) => x.id === id);
    const client = errors[id] && q ? questionError(q, answers, slotsOn) : "";
    if (client) return client;
    const server = serverErrors[id];
    return server && server.snapshot === snapshotOf(id, answers) ? server.message : "";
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

            {!slotsOn && slotNotice && step.questions.some((q) => q.type === "slot") && (
              <p
                role="alert"
                data-testid="slot-notice"
                className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {slotNotice}
              </p>
            )}
            {visibleQuestions(step, answers, slotsOn).map((q) => (
              <QuestionField
                key={q.id}
                form={form}
                q={q}
                all={allQuestions}
                error={errorOf(q.id)}
                slots={{
                  loading: slotQuery.isPending || slotQuery.isFetching,
                  data: slotQuery.data,
                  notice: answers[SLOT_ID] ? "" : slotNotice,
                }}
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
