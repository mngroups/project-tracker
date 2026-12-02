"use client";

import { FilePreviewer } from "@mono/ui/file-previewer";
import { type ReactNode, useState } from "react";

import type { Attachment } from "@/features/project-detail/schema";

import { getIntakeFileUrlAction } from "../actions/intakes.actions";

/** Same as the project files preview, resolving presigned URLs through the intake download route. */
export function useIntakeFilePreview(
  intakeId: string,
  files: Attachment[]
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
      title="Lampiran"
      resolveUrl={(file) => getIntakeFileUrlAction(intakeId, file.id)}
    />
  );
  return { preview: setActiveId, modal };
}
