"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFormDraft } from "@mono/hooks/form-draft";
import { useModalToggle } from "@mono/hooks/next";
import {
  DynamicModal,
  FloatingInput,
  FloatingSelect,
  FloatingTextarea,
  Form,
  FormDatePicker,
} from "@mono/ui";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";

import { useCreateProject, useProjectTemplates, useUpdateProject } from "../hooks/use-projects";
import {
  NO_TEMPLATE,
  PROJECT_HEALTH_LABEL,
  PROJECT_HEALTHS,
  PROJECT_STATUS_LABEL,
  PROJECT_STATUSES,
  type Project,
  type ProjectFormValues,
  type ProjectTemplate,
  projectFormSchema,
} from "../schema";

const EMPTY: ProjectFormValues = {
  code: "",
  name: "",
  description: "",
  status: "planning",
  health: "on_track",
  start_date: "",
  target_date: "",
  pm_name: "",
  pm_email: "",
  pm_phone: "",
  staging_url: "",
  staging_version: "",
  template_id: NO_TEMPLATE,
};

const STATUS_OPTIONS = PROJECT_STATUSES.map((value) => ({
  label: PROJECT_STATUS_LABEL[value],
  value,
}));
const HEALTH_OPTIONS = PROJECT_HEALTHS.map((value) => ({
  label: PROJECT_HEALTH_LABEL[value],
  value,
}));

const toValues = (project: Project): ProjectFormValues => ({
  code: project.code,
  name: project.name,
  description: project.description,
  status: project.status,
  health: project.health,
  start_date: project.start_date ?? "",
  target_date: project.target_date ?? "",
  pm_name: project.pm_name ?? "",
  pm_email: project.pm_email ?? "",
  pm_phone: project.pm_phone ?? "",
  staging_url: project.staging_url ?? "",
  staging_version: project.staging_version ?? "",
});

type ProjectFormModalProps =
  | { mode: "create"; project?: undefined }
  | { mode: "edit"; project: Project };

/**
 * Create / edit form. Open state lives in `?modal=project-form` (plus `&target=<id>`
 * when editing), so any component may open it with `useModalToggle("project-form")`.
 */
export function ProjectFormModal({ mode, project }: ProjectFormModalProps) {
  const [open, setOpen] = useModalToggle("project-form", project?.id ?? null);
  const create = useCreateProject();
  const update = useUpdateProject(project?.id ?? "");
  const mutation = mode === "edit" ? update : create;
  const initial = project ? toValues(project) : EMPTY;

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    mode: "onChange",
    defaultValues: initial,
  });

  // Reset on open, before the draft hook restores saved values.
  // Only on the closed -> open transition: a refetch of `project` must not wipe edits.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open && !wasOpen.current) form.reset(project ? toValues(project) : EMPTY);
    wasOpen.current = open;
  }, [open, form, project]);
  const { clearDraft } = useFormDraft(form, {
    key: open ? `project-form:${mode === "edit" ? `edit:${project.id}` : "create"}` : null,
  });

  const close = () => {
    clearDraft();
    setOpen(false);
  };

  const submit = form.handleSubmit((values) => mutation.mutate(values, { onSuccess: close }));
  const { isValid, isDirty } = form.formState;

  const templates = useProjectTemplates(open && mode === "create");
  const templateOptions = [
    { label: "Tanpa template", value: NO_TEMPLATE },
    ...(templates.data ?? []).map((t) => ({ label: t.name, value: t.id })),
  ];
  const templateId = form.watch("template_id");
  const picked = templates.data?.find((t) => t.id === templateId);

  return (
    <DynamicModal
      open={open}
      // Opening goes through the URL, so the modal only ever reports a close. Batal and ×
      // also land here: no `onCancel`, or the close (history.back) would run twice.
      onOpenChange={close}
      title={mode === "edit" ? "Ubah Project" : "Tambah Project"}
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!(isValid && isDirty)}
      loading={mutation.isPending}
      testId="project-form-modal"
    >
      <Form {...form}>
        <form onSubmit={submit} className="space-y-4">
          <FloatingInput
            control={form.control}
            name="code"
            label="Kode"
            placeholder="contoh: PRO-01"
          />
          <FloatingInput control={form.control} name="name" label="Nama" />
          <FloatingInput control={form.control} name="pm_name" label="Project Manager" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FloatingInput
              control={form.control}
              name="pm_email"
              label="Email PM"
              type="email"
              placeholder="contoh: rina@perusahaan.id"
            />
            <FloatingInput
              control={form.control}
              name="pm_phone"
              label="WhatsApp PM"
              inputMode="tel"
              placeholder="contoh: 0812 3456 7890"
            />
          </div>
          <FloatingTextarea control={form.control} name="description" label="Deskripsi" />
          <section className="space-y-3" aria-labelledby="project-staging">
            <h3 id="project-staging" className="text-sm font-semibold">
              Lingkungan uji
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="md:col-span-2">
                <FloatingInput
                  control={form.control}
                  name="staging_url"
                  label="URL staging"
                  placeholder="contoh: https://staging.perusahaan.id"
                  inputMode="url"
                />
              </div>
              <FloatingInput control={form.control} name="staging_version" label="Versi" />
            </div>
          </section>
          {mode === "create" && (
            <div className="space-y-2">
              <FloatingSelect
                control={form.control}
                name="template_id"
                label="Template milestone"
                options={templateOptions}
                loading={templates.isLoading}
                testId="project-template"
              />
              {picked ? (
                <TemplatePreview template={picked} />
              ) : (
                <p className="text-xs text-muted-foreground">
                  Pilih template agar milestone dan task terisi otomatis.
                </p>
              )}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FloatingSelect
              control={form.control}
              name="status"
              label="Status"
              options={STATUS_OPTIONS}
            />
            <FloatingSelect
              control={form.control}
              name="health"
              label="Kondisi"
              options={HEALTH_OPTIONS}
            />
            <FormDatePicker
              control={form.control}
              name="start_date"
              label="Tanggal mulai"
              testId="project-start-date"
            />
            <FormDatePicker
              control={form.control}
              name="target_date"
              label="Tanggal target"
              testId="project-target-date"
            />
          </div>
        </form>
      </Form>
    </DynamicModal>
  );
}

function TemplatePreview({ template }: { template: ProjectTemplate }) {
  const tasks = template.milestones.reduce((sum, m) => sum + m.task_count, 0);
  return (
    <div className="rounded-md border bg-muted/40 p-3 text-sm" data-testid="template-preview">
      <p className="text-muted-foreground">
        {template.milestones.length} milestone · {tasks} task akan dibuat. Semuanya bisa diubah
        setelah project dibuat.
      </p>
      <ol className="mt-2 space-y-1">
        {template.milestones.map((m, i) => (
          <li key={m.title} className="flex justify-between gap-3">
            <span className="min-w-0 truncate">
              {i + 1}. {m.title}
            </span>
            <span className="shrink-0 text-muted-foreground">{m.task_count} task</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
