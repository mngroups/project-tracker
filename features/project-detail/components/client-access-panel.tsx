"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useCan } from "@mono/auth/react";
import { Button, DynamicModal, FloatingInput, Form, Skeleton } from "@mono/ui";
import { Trash2, UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ClientGrantBlock } from "@/features/intakes/components/client-grant-block";
import { DoneButton } from "@/features/intakes/components/share-actions";
import type { MemberGrant } from "@/features/intakes/schema";
import { formatProjectDay } from "@/features/projects/helpers/format-date";

import { useAddMember, useMembers, useRemoveMember } from "../hooks/use-members";
import type { Member } from "../schema";

const addClientSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(100, "Maksimal 100 karakter"),
  email: z.string().trim().min(1, "Email wajib diisi").max(254).pipe(z.email("Email tidak valid")),
});
type AddClientValues = z.infer<typeof addClientSchema>;
const EMPTY: AddClientValues = { name: "", email: "" };

function AddClientModal({
  projectId,
  open,
  onClose,
}: {
  projectId: string;
  open: boolean;
  onClose: () => void;
}) {
  const add = useAddMember(projectId);
  const [grant, setGrant] = useState<MemberGrant | null>(null);
  const form = useForm<AddClientValues>({
    resolver: zodResolver(addClientSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const close = () => {
    form.reset(EMPTY);
    setGrant(null);
    add.reset();
    onClose();
  };
  const submit = form.handleSubmit((values) =>
    add.mutate(values, {
      onSuccess: (result) => {
        setGrant(result);
        // The temporary password must not linger in the mutation cache.
        add.reset();
      },
    })
  );

  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && close()}
      title={grant ? "Akses klien diberikan" : "Tambah klien"}
      description={grant ? undefined : "Klien bisa memantau project ini dan menyetujui milestone."}
      confirmLabel="Tambah"
      cancelLabel="Batal"
      footer={grant ? <DoneButton onClick={close} /> : undefined}
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={add.isPending}
      testId="add-client-modal"
    >
      {grant ? (
        <ClientGrantBlock grant={grant} />
      ) : (
        <Form {...form}>
          <form onSubmit={submit} className="space-y-4">
            <FloatingInput control={form.control} name="name" label="Nama" />
            <FloatingInput control={form.control} name="email" label="Email" type="email" />
          </form>
        </Form>
      )}
    </DynamicModal>
  );
}

/** "Akses klien" on the project overview: who can see the project as a client (PM only). */
export function ClientAccessPanel({ projectId }: { projectId: string }) {
  const canManage = useCan("project:manage");
  // The members query only runs for managers, so other viewers never hit the route.
  return canManage ? <MembersPanel projectId={projectId} /> : null;
}

function MembersPanel({ projectId }: { projectId: string }) {
  const { data, isLoading, isError } = useMembers(projectId);
  const remove = useRemoveMember(projectId);
  const [addOpen, setAddOpen] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);

  return (
    <section className="min-w-0 space-y-3 rounded-2xl border bg-card p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Akses klien
        </h2>
        <Button
          variant="outline"
          size="sm"
          className="min-h-10"
          onClick={() => setAddOpen(true)}
          data-testid="client-add"
        >
          <UserPlus />
          Tambah klien
        </Button>
      </div>
      {isLoading ? (
        <Skeleton data-testid="members-skeleton" className="h-12 w-full" />
      ) : isError ? (
        <p className="text-sm text-muted-foreground">Gagal memuat akses klien.</p>
      ) : data && data.length > 0 ? (
        <ul className="divide-y" data-testid="member-list">
          {data.map((m) => (
            <li key={m.user_id} className="flex min-w-0 items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-medium">{m.name}</p>
                <p className="truncate text-sm text-muted-foreground">{m.email}</p>
                <p className="text-xs text-muted-foreground">
                  Ditambahkan {formatProjectDay(m.added_at)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="min-h-10 shrink-0 text-destructive hover:text-destructive"
                aria-label={`Cabut akses ${m.name}`}
                onClick={() => setRemoving(m)}
              >
                <Trash2 />
                <span className="max-md:sr-only">Cabut</span>
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Belum ada klien. Tambahkan klien agar ia bisa memantau project ini.
        </p>
      )}

      <AddClientModal projectId={projectId} open={addOpen} onClose={() => setAddOpen(false)} />
      <DynamicModal
        open={removing !== null}
        onOpenChange={(next) => !next && setRemoving(null)}
        title="Cabut akses klien?"
        description={`${removing?.name ?? "Klien"} tidak bisa lagi membuka project ini. Akunnya tetap ada.`}
        variant="danger"
        confirmLabel="Cabut akses"
        loading={remove.isPending}
        onConfirm={() =>
          removing && remove.mutate(removing.user_id, { onSuccess: () => setRemoving(null) })
        }
        testId="confirm-remove-client-modal"
      />
    </section>
  );
}
