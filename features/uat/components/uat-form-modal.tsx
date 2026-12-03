"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFormDraft } from "@mono/hooks/form-draft";
import { useModalParam } from "@mono/hooks/next";
import {
  Button,
  DynamicModal,
  FloatingInput,
  FloatingSelect,
  FloatingTextarea,
  Form,
  FormDatePicker,
} from "@mono/ui";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useFieldArray, useForm } from "react-hook-form";

import type { Project } from "@/features/projects/schema";

import { DURATION_OPTIONS, splitStartsAt, timeOptions, toStartsAt } from "../helpers/schedule";
import { useCreateUat, useUat, useUpdateUat } from "../hooks/use-uat";
import { isOpenSession, type UatFormValues, type UatInput, uatFormSchema } from "../schema";

export const UAT_FORM_MODAL = "uat-form";
const MODES = [UAT_FORM_MODAL] as const;

const EMPTY: UatFormValues = {
  date: "",
  time: "10:00",
  duration_minutes: "60",
  meeting_url: "",
  staging_url: "",
  build_version: "",
  review_until: "",
  notes: "",
  scenarios: [],
};

/** Always include the stored duration, even when it is not one of the presets. */
const durationOptions = (minutes: string) =>
  DURATION_OPTIONS.some((o) => o.value === minutes)
    ? DURATION_OPTIONS
    : [...DURATION_OPTIONS, { label: `${minutes} menit`, value: minutes }];

/**
 * PM "Siap UAT": schedules the client's UAT session for a milestone (`?modal=uat-form&target=<id>`),
 * or edits the open one. Date and time are the viewer's local time.
 */
export function UatFormModal({ project }: { project: Project }) {
  const { modal, closeModal } = useModalParam(MODES);
  const open = !!modal;
  const milestone = project.milestones.find((m) => m.id === modal?.target);
  const { data, isLoading } = useUat(project.id, milestone?.id ?? "", open && !!milestone);
  const existing = isOpenSession(data?.session) ? data?.session : null;
  const create = useCreateUat(project.id);
  const update = useUpdateUat(project.id);
  const pending = create.isPending || update.isPending;

  const form = useForm<UatFormValues>({
    resolver: zodResolver(uatFormSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const scenarios = useFieldArray({ control: form.control, name: "scenarios" });

  // Reset once per opening, after the session (if any) has loaded.
  const ready = open && !!milestone && !isLoading;
  const initialised = useRef(false);
  useEffect(() => {
    if (!ready) {
      initialised.current = false;
      return;
    }
    if (initialised.current || !milestone) return;
    initialised.current = true;
    if (existing) {
      const { date, time } = splitStartsAt(existing.starts_at);
      form.reset({
        date,
        time,
        duration_minutes: String(existing.duration_minutes),
        meeting_url: existing.meeting_url ?? "",
        // Only the session's own override; the project's value shows as the placeholder.
        staging_url: existing.staging_url ?? "",
        build_version: existing.build_version ?? "",
        review_until: existing.review_until ?? "",
        notes: existing.notes,
        scenarios: existing.scenarios.map((s) => ({
          id: s.id,
          task_id: s.task_id,
          title: s.title,
        })),
      });
    } else {
      form.reset({
        ...EMPTY,
        staging_url: project.staging_url ?? "",
        build_version: project.staging_version ?? "",
        scenarios: [...milestone.tasks]
          .filter((t) => !t.is_internal)
          .sort((a, b) => a.position - b.position)
          .map((t) => ({ task_id: t.id, title: t.title })),
      });
    }
  }, [ready, milestone, existing, data, project.staging_url, project.staging_version, form]);

  const { clearDraft } = useFormDraft(form, {
    key: ready ? `uat-form:${milestone?.id}` : null,
  });
  const close = () => {
    clearDraft();
    closeModal();
  };

  const submit = form.handleSubmit((values) => {
    if (!milestone) return;
    const input: UatInput = {
      starts_at: toStartsAt(values.date, values.time),
      duration_minutes: Number(values.duration_minutes),
      meeting_url: values.meeting_url,
      staging_url: values.staging_url,
      build_version: values.build_version,
      review_until: values.review_until,
      notes: values.notes,
      scenarios: values.scenarios.map((s) => ({
        ...(s.id ? { id: s.id } : {}),
        ...(s.task_id ? { task_id: s.task_id } : {}),
        title: s.title,
      })),
    };
    if (existing) update.mutate({ sessionId: existing.id, input }, { onSuccess: close });
    else create.mutate({ milestoneId: milestone.id, input }, { onSuccess: close });
  });
  const { isValid } = form.formState;

  return (
    <DynamicModal
      open={open}
      onOpenChange={close}
      title={existing ? "Ubah sesi UAT" : "Siap UAT"}
      description={milestone?.title}
      confirmLabel={existing ? "Simpan" : "Jadwalkan UAT"}
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!ready || !isValid}
      loading={pending}
      testId="uat-form-modal"
    >
      <Form {...form}>
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Klien akan diminta menguji skenario di bawah. Waktu memakai zona waktu perangkat Anda.
          </p>
          <FormDatePicker control={form.control} name="date" label="Tanggal" testId="uat-date" />
          <div className="grid grid-cols-2 gap-4">
            <FloatingSelect
              control={form.control}
              name="time"
              label="Jam"
              options={timeOptions(form.watch("time"))}
              testId="uat-time"
            />
            <FloatingSelect
              control={form.control}
              name="duration_minutes"
              label="Durasi"
              options={durationOptions(form.watch("duration_minutes"))}
              testId="uat-duration"
            />
          </div>
          <FloatingInput
            control={form.control}
            name="meeting_url"
            label="Link meeting"
            placeholder="https://meet.google.com/…"
            inputMode="url"
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FloatingInput
              control={form.control}
              name="staging_url"
              label="URL staging"
              placeholder={project.staging_url ?? "https://staging…"}
              inputMode="url"
            />
            <FloatingInput control={form.control} name="build_version" label="Versi" />
          </div>
          <FormDatePicker
            control={form.control}
            name="review_until"
            label="Uji mandiri sampai"
            testId="uat-review-until"
          />
          <FloatingTextarea control={form.control} name="notes" label="Catatan" maxChars={2000} />
          <section className="space-y-3" aria-labelledby="uat-scenarios">
            <h3 id="uat-scenarios" className="text-sm font-semibold">
              Skenario uji
            </h3>
            <ul className="space-y-3">
              {scenarios.fields.map((field, i) => (
                <li key={field.id} className="flex min-w-0 items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <FloatingInput
                      control={form.control}
                      name={`scenarios.${i}.title`}
                      label={`Skenario ${i + 1}`}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-10 shrink-0"
                    aria-label={`Hapus skenario ${i + 1}`}
                    onClick={() => scenarios.remove(i)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
            <Button
              type="button"
              variant="outline"
              className="min-h-10"
              onClick={() => scenarios.append({ title: "" })}
            >
              <Plus />
              Tambah skenario
            </Button>
          </section>
        </form>
      </Form>
    </DynamicModal>
  );
}
