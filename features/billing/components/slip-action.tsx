"use client";

import { unwrapServerAction } from "@mono/auth";
import { useCan } from "@mono/auth/react";
import { useUploadQueue } from "@mono/hooks/upload";
import { Button, DynamicModal } from "@mono/ui";
import { FileUploadDropzone } from "@mono/ui/file-upload";
import { getErrorMessage } from "@mono/utils";
import { useRef, useState } from "react";

import { presignAttachmentAction } from "@/features/project-detail/actions/attachments.actions";
import { useCommitAttachments } from "@/features/project-detail/hooks/use-attachments";
import { UPLOAD_ACCEPT, UPLOAD_MAX_MB } from "@/features/project-detail/schema";
import { toast } from "@/lib/toast";

import { useInvoiceMutations } from "../hooks/use-billing";

type Props = {
  projectId: string;
  invoiceId: string;
  paymentId: string;
  received: boolean;
  /** An archived project takes no uploads: mark without a file there. */
  allowFile?: boolean;
};

/** "Tandai diterima" (with an optional file of the bukti potong), or undo it. */
export function SlipAction({ projectId, invoiceId, paymentId, received, allowFile = true }: Props) {
  const m = useInvoiceMutations(projectId, invoiceId);
  const [open, setOpen] = useState(false);

  if (received) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="min-h-10"
        disabled={m.unmarkSlip.isPending}
        onClick={() => m.unmarkSlip.mutate(paymentId)}
      >
        Batalkan tanda
      </Button>
    );
  }
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-10"
        onClick={() => setOpen(true)}
      >
        Tandai diterima
      </Button>
      {open && (
        <SlipModal
          projectId={projectId}
          allowFile={allowFile}
          pending={m.markSlip.isPending}
          onClose={() => setOpen(false)}
          onMark={(attachmentId) =>
            m.markSlip.mutate({ paymentId, attachmentId }, { onSuccess: () => setOpen(false) })
          }
        />
      )}
    </>
  );
}

function SlipModal({
  projectId,
  allowFile,
  pending,
  onClose,
  onMark,
}: {
  projectId: string;
  allowFile: boolean;
  pending: boolean;
  onClose: () => void;
  onMark: (attachmentId?: string) => void;
}) {
  const canUpload = useCan("project.attachment:upload") && allowFile;
  const canSeeInternal = useCan("project.internal:view");
  const commit = useCommitAttachments(projectId);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  // The queue only carries `uploadId`; the commit also needs the key the presign returned.
  const s3Key = useRef("");
  /** A committed file is linked again, not uploaded twice, if marking failed. */
  const attachmentId = useRef<string | undefined>(undefined);

  const queue = useUploadQueue({
    mode: "onSubmit",
    presign: async (f) => {
      const res = unwrapServerAction(
        await presignAttachmentAction({
          filename: f.name,
          content_type: f.type || "application/octet-stream",
          size: f.size,
        })
      );
      s3Key.current = res.s3_key;
      return res;
    },
  });

  const submit = async () => {
    if (!file || attachmentId.current) return onMark(attachmentId.current);
    setUploading(true);
    try {
      const [uploaded] = await queue.uploadAll();
      const [saved] = await commit.mutateAsync([
        {
          upload_uuid: uploaded.uploadId,
          s3_key: s3Key.current,
          file_name: uploaded.file.name,
          // A tax document: kept from the client where the uploader may do that.
          ...(canSeeInternal && { is_internal: true }),
        },
      ]);
      attachmentId.current = saved.id;
      onMark(saved.id);
    } catch (error) {
      // The commit hook already toasts its own failure; this covers presign/transfer errors.
      if (!commit.isError) toast.error(getErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  return (
    <DynamicModal
      open
      onOpenChange={onClose}
      title="Bukti potong diterima?"
      description={
        canUpload ? "File bukti potong boleh dilampirkan (opsional)." : "Tandai sudah diterima."
      }
      confirmLabel="Tandai diterima"
      loading={uploading || pending}
      onConfirm={submit}
      testId="slip-modal"
    >
      {canUpload && (
        <FileUploadDropzone
          testId="slip-dropzone"
          value={file}
          onChange={(next: File | null) => {
            attachmentId.current = undefined;
            setFile(next);
            queue.sync(next ? [next] : []);
          }}
          accept={UPLOAD_ACCEPT}
          maxSizeMB={UPLOAD_MAX_MB}
          helperText={`PDF atau gambar. Maksimal ${UPLOAD_MAX_MB} MB.`}
          uploads={queue.items}
          onRetry={queue.retry}
          onCancel={queue.cancel}
        />
      )}
    </DynamicModal>
  );
}
