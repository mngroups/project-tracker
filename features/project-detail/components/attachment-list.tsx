"use client";

import { Button, StatusLabel } from "@mono/ui";
import { cn, formatDecimalIndonesian } from "@mono/utils";
import {
  Download,
  Eye,
  File,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  Flag,
  Trash2,
} from "lucide-react";

import { formatProjectDay } from "@/features/projects/helpers/format-date";

import type { Attachment } from "../schema";

/** `@mono/utils` has no byte formatter, so a small one lives here. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i += 1;
  }
  return `${formatDecimalIndonesian(value, 1)} ${units[i]}`;
}

/** Icon and tint per file family, from the MIME type first, then the extension. */
export function fileKind(a: Pick<Attachment, "file_name" | "content_type">) {
  const ext = a.file_name.split(".").pop()?.toLowerCase() ?? "";
  const type = a.content_type;
  if (type === "application/pdf" || ext === "pdf")
    return {
      Icon: FileText,
      tone: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
    };
  if (type.startsWith("image/"))
    return {
      Icon: FileImage,
      tone: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
    };
  if (/sheet|excel|csv/.test(type) || ["xls", "xlsx", "csv"].includes(ext))
    return {
      Icon: FileSpreadsheet,
      tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
    };
  if (/zip|compressed/.test(type) || ext === "zip")
    return {
      Icon: FileArchive,
      tone: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
    };
  if (/word|document|text/.test(type) || ["doc", "docx", "txt"].includes(ext))
    return { Icon: FileText, tone: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300" };
  return { Icon: File, tone: "bg-muted text-muted-foreground" };
}

type Props = {
  items: Attachment[];
  /** Milestone titles by id, for the chip on files that belong to one. */
  milestoneTitles?: Map<string, string>;
  downloadingId?: string | null;
  onPreview?: (id: string) => void;
  onDownload: (id: string) => void;
  onDelete?: (id: string) => void;
  className?: string;
};

export function AttachmentList({
  items,
  milestoneTitles,
  downloadingId,
  onPreview,
  onDownload,
  onDelete,
  className,
}: Props) {
  return (
    <ul
      className={cn("divide-y rounded-2xl border bg-card", className)}
      data-testid="attachment-list"
    >
      {items.map((a) => {
        const { Icon, tone } = fileKind(a);
        const milestone = a.milestone_id ? milestoneTitles?.get(a.milestone_id) : undefined;
        return (
          <li key={a.id} className="flex min-w-0 items-center gap-3 p-3 md:p-4">
            <span
              className={cn(
                "inline-flex size-11 shrink-0 items-center justify-center rounded-xl",
                tone
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 font-medium break-all">{a.file_name}</span>
                {a.is_internal && <StatusLabel tone="default">Internal</StatusLabel>}
              </div>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs break-words text-muted-foreground">
                <span>
                  {formatBytes(a.size)} · {a.uploaded_by_name ?? "-"} ·{" "}
                  {formatProjectDay(a.created_at)}
                </span>
                {milestone && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">
                    <Flag className="size-3" aria-hidden />
                    {milestone}
                  </span>
                )}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              {onPreview && (
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-10"
                  aria-label={`Lihat ${a.file_name}`}
                  onClick={() => onPreview(a.id)}
                >
                  <Eye />
                  <span className="max-sm:sr-only">Lihat</span>
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="min-h-10"
                aria-label={`Unduh ${a.file_name}`}
                disabled={downloadingId === a.id}
                onClick={() => onDownload(a.id)}
              >
                <Download />
                <span className="max-md:sr-only">Unduh</span>
              </Button>
              {a.can_delete && onDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-10 text-destructive hover:text-destructive"
                  aria-label={`Hapus ${a.file_name}`}
                  onClick={() => onDelete(a.id)}
                >
                  <Trash2 />
                  <span className="max-md:sr-only">Hapus</span>
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
