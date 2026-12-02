"use client";

import { FilePreviewer } from "@mono/ui/file-previewer";
import { type ReactNode, useState } from "react";

import { getDownloadUrlAction } from "../actions/attachments.actions";
import type { Attachment } from "../schema";

/**
 * Preview modal for a project's files (images, PDF, .docx; a download prompt otherwise).
 * URLs are presigned on open, since they expire after a few minutes.
 */
export function useFilePreview(
  projectId: string,
  files: Attachment[],
  title = "File"
): { preview: (id: string) => void; modal: ReactNode } {
  const [activeId, setActiveId] = useState<string | null>(null);
  const modal = (
    <FilePreviewer
      open={activeId !== null}
      onOpenChange={(open) => !open && setActiveId(null)}
      files={files.map((f) => ({
        id: f.id,
        name: f.file_name,
        url: "",
        size: f.size,
        mimeType: f.content_type,
      }))}
      initialFileId={activeId}
      title={title}
      resolveUrl={(file) => getDownloadUrlAction(projectId, file.id)}
    />
  );
  return { preview: setActiveId, modal };
}
