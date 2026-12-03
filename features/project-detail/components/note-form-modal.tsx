"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFormDraft } from "@mono/hooks/form-draft";
import { useModalParam } from "@mono/hooks/next";
import { DynamicModal, FloatingTextarea, Form } from "@mono/ui";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";

import { useNoteMutations, useNotes } from "@/features/activity/hooks/use-activity";
import { type NoteFormValues, noteFormSchema } from "@/features/activity/schema";

import { FormActions } from "./form-actions";

export const NOTE_FORM_MODAL = "note-form";
export const NOTE_DELETE_MODAL = "note-delete";
const MODES = [NOTE_FORM_MODAL, NOTE_DELETE_MODAL] as const;

const EMPTY: NoteFormValues = { body: "" };

/** Write (`target` absent) or edit (`target=<note id>`) a PM note, plus its delete confirmation. */
export function NoteFormModal({ projectId }: { projectId: string }) {
  const { modal, closeModal } = useModalParam(MODES);
  const open = modal?.mode === NOTE_FORM_MODAL;
  const target = open ? modal.target : null;
  const { data: noteList } = useNotes(projectId);
  const note = target ? noteList?.items.find((n) => n.id === target) : undefined;
  const { create, update, remove } = useNoteMutations(projectId);
  const mutation = target ? update : create;
  const initial: NoteFormValues = note ? { body: note.body } : EMPTY;

  const form = useForm<NoteFormValues>({
    resolver: zodResolver(noteFormSchema),
    mode: "onChange",
    defaultValues: initial,
  });

  // Seed once per target (and once the edited note loads, if still untouched).
  // Reopening the same target keeps what was typed; only Batal/success clear it.
  const { isDirty } = form.formState;
  const seeded = useRef<{ target: string | null; loaded: boolean } | null>(null);
  useEffect(() => {
    if (!open) return;
    const prev = seeded.current;
    const loaded = !!note;
    const targetChanged = !prev || prev.target !== (target ?? null);
    if (targetChanged || (loaded && !prev.loaded && !isDirty)) {
      form.reset(note ? { body: note.body } : EMPTY);
    }
    seeded.current = { target: target ?? null, loaded };
  });
  // The draft key stays put while closed: dropping it would erase the draft on an
  // overlay/Escape dismissal.
  const draftKey = useRef<string | null>(null);
  if (open) draftKey.current = `note-form:${projectId}:${target ?? "new"}`;
  const { clearDraft } = useFormDraft(form, { key: draftKey.current });

  const close = () => {
    clearDraft();
    form.reset(initial);
    closeModal();
  };

  const submit = form.handleSubmit((values) => {
    if (target) update.mutate({ noteId: target, ...values }, { onSuccess: close });
    else create.mutate(values, { onSuccess: close });
  });

  const deleting = modal?.mode === NOTE_DELETE_MODAL ? modal.target : null;

  return (
    <>
      <DynamicModal
        open={open}
        onOpenChange={() => closeModal()}
        title={target ? "Ubah Catatan" : "Tulis Catatan"}
        testId="note-form-modal"
      >
        <Form {...form}>
          <form onSubmit={submit} className="space-y-4">
            <FloatingTextarea control={form.control} name="body" label="Catatan" />
            <FormActions
              onCancel={close}
              pending={mutation.isPending}
              disabled={!(form.formState.isValid && (target ? form.formState.isDirty : true))}
            />
          </form>
        </Form>
      </DynamicModal>
      <DynamicModal
        open={!!deleting}
        onOpenChange={closeModal}
        title="Hapus catatan?"
        description="Catatan ini akan dihapus. Tindakan ini tidak dapat dibatalkan."
        variant="danger"
        confirmLabel="Hapus"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting, { onSuccess: closeModal })}
        testId="note-delete-modal"
      />
    </>
  );
}
