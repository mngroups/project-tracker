"use client";

import { Button, DynamicModal, InfoNote } from "@mono/ui";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAddMember } from "@/features/project-detail/hooks/use-members";

import type { ApproveResult, MemberGrant } from "../schema";
import { ClientGrantBlock } from "./client-grant-block";
import { DoneButton } from "./share-actions";

/**
 * After approval: a link to the new project and what happened to the client's access.
 * `failed` offers a retry through the members route; the temporary password only ever lives
 * in this component's props/state and is gone once the modal closes.
 */
export function ApproveResultModal({
  result,
  contact,
  onClose,
}: {
  result: ApproveResult | null;
  contact: { name: string; email: string; phone: string };
  onClose: () => void;
}) {
  const router = useRouter();
  const addMember = useAddMember(result?.project_id ?? "");
  const [retried, setRetried] = useState<MemberGrant | null>(null);
  const grant = retried ?? result?.client ?? null;

  const close = () => {
    setRetried(null);
    addMember.reset();
    onClose();
  };

  return (
    <DynamicModal
      open={result !== null}
      onOpenChange={(next) => !next && close()}
      title="Calon project disetujui"
      description="Project baru sudah dibuat."
      footer={
        <div className="flex w-full flex-col-reverse gap-2 md:w-auto md:flex-row">
          <DoneButton label="Tutup" onClick={close} />
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => result && router.push(`/projects/${result.project_id}`)}
          >
            Buka project
          </Button>
        </div>
      }
      testId="approve-result-modal"
    >
      <div className="min-w-0 space-y-4">
        {grant ? (
          <ClientGrantBlock grant={grant} phone={contact.phone} />
        ) : result?.client_access === "failed" ? (
          <div className="space-y-3" data-testid="client-access-failed">
            <InfoNote
              type="warning"
              description="Akun klien belum berhasil dibuat, tetapi project sudah ada. Coba lagi untuk membuat akses klien."
            />
            <Button
              type="button"
              variant="outline"
              className="min-h-10"
              disabled={addMember.isPending}
              onClick={() =>
                addMember.mutate(
                  { name: contact.name, email: contact.email },
                  { onSuccess: setRetried }
                )
              }
            >
              Coba lagi
            </Button>
          </div>
        ) : (
          <InfoNote
            type="info"
            description="Akun klien tidak dibuat. Tambahkan klien dari panel Akses klien di project."
          />
        )}
      </div>
    </DynamicModal>
  );
}
