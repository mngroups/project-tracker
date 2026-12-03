"use client";

import { unwrapServerAction } from "@mono/auth";
import { useUploadQueue } from "@mono/hooks/upload";
import { Button } from "@mono/ui";
import { FileUploadDropzone } from "@mono/ui/file-upload";
import { getErrorMessage } from "@mono/utils";
import { FileText, Loader2 } from "lucide-react";
import { useRef, useState } from "react";

import { formatBytes } from "@/features/project-detail/components/attachment-list";
import { toast } from "@/lib/toast";

import { presignIntakeFileAction } from "../actions/intake.actions";
import { useCommitIntakeFile } from "../hooks/use-intake";
import { FILE_ACCEPT, FILE_MAX_MB, type IntakeFile, MAX_INTAKE_FILES } from "../schema";

/** Step 4 (invite links only): upload up to 5 files, committed one by one to the draft. */
export function IntakeAttachmentsStep({
  token,
  files,
  onCommitted,
}: {
  token: string;
  files: IntakeFile[];
  onCommitted: (file: IntakeFile) => void;
}) {
  const commit = useCommitIntakeFile(token);
  const [picked, setPicked] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const s3Keys = useRef(new Map<string, string>());
  const remaining = MAX_INTAKE_FILES - files.length;

  const queue = useUploadQueue({
    mode: "onSubmit",
    presign: async (file) => {
      const res = unwrapServerAction(
        await presignIntakeFileAction(token, {
          filename: file.name,
          content_type: file.type || "application/octet-stream",
          size: file.size,
        })
      );
      s3Keys.current.set(res.uploadId, res.s3_key);
      return res;
    },
  });

  const upload = async () => {
    setSubmitting(true);
    try {
      const uploaded = await queue.uploadAll();
      for (const u of uploaded) {
        const saved = await commit.mutateAsync({
          upload_uuid: u.uploadId,
          s3_key: s3Keys.current.get(u.uploadId) ?? "",
          file_name: u.file.name,
        });
        onCommitted(saved);
      }
      setPicked([]);
      s3Keys.current.clear();
      queue.reset();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      <p className="text-sm text-muted-foreground">
        Opsional. Lampirkan dokumen pendukung seperti brief, wireframe atau contoh referensi
        (maksimal {MAX_INTAKE_FILES} berkas).
      </p>
      {files.length > 0 && (
        <ul className="space-y-2" aria-label="Berkas terunggah">
          {files.map((f) => (
            <li key={f.id} className="flex min-w-0 items-center gap-3 rounded-xl border p-3">
              <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{f.file_name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(f.size)}</span>
            </li>
          ))}
        </ul>
      )}
      {remaining > 0 ? (
        <>
          <FileUploadDropzone
            multiple
            testId="intake-dropzone"
            value={picked}
            onChange={(next) => {
              setPicked(next);
              queue.sync(next);
            }}
            accept={FILE_ACCEPT}
            maxSizeMB={FILE_MAX_MB}
            maxFiles={remaining}
            helperText={`PDF, gambar, Office, ZIP, TXT/CSV. Maksimal ${FILE_MAX_MB} MB per berkas.`}
            uploads={queue.items}
            onRetry={queue.retry}
            onCancel={queue.cancel}
          />
          {picked.length > 0 && (
            <Button
              type="button"
              className="min-h-10"
              disabled={submitting || queue.isUploading || queue.hasErrors}
              onClick={upload}
            >
              {(submitting || queue.isUploading) && <Loader2 className="animate-spin" />}
              Unggah berkas
            </Button>
          )}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Batas {MAX_INTAKE_FILES} berkas tercapai.</p>
      )}
    </div>
  );
}
