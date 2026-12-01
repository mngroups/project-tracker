"use client";

import { Can } from "@mono/auth/react";
import { useModalParam } from "@mono/hooks/next";
import {
  Avatar,
  AvatarFallback,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Skeleton,
} from "@mono/ui";
import { MoreHorizontal, Pencil } from "lucide-react";
import { relativeTime } from "@/features/activity/helpers/relative-time";
import { useLatestUpdate, useNotes } from "@/features/activity/hooks/use-activity";
import type { NoteItem, WeeklyUpdateItem } from "@/features/activity/schema";
import { formatWeekRange } from "@/features/projects/helpers/format-date";

import { NOTE_DELETE_MODAL, NOTE_FORM_MODAL } from "./note-form-modal";

const MODES = [NOTE_FORM_MODAL, NOTE_DELETE_MODAL] as const;
const WEEK_MS = 7 * 24 * 3_600_000;
const CAPTION = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

const MILESTONE_VERB: Record<string, string> = {
  milestone_started: "dimulai",
  milestone_submitted: "diajukan",
  milestone_approved: "disetujui",
  milestone_changes_requested: "perlu revisi",
};

type Summary = WeeklyUpdateItem["summary"];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

function summarySentence(summary: Summary): string {
  if (summary.empty) return "Tidak ada perubahan minggu ini";
  const parts: string[] = [];
  if (summary.tasks_done > 0) parts.push(`${summary.tasks_done} task selesai.`);
  for (const m of summary.milestones) {
    const verb = MILESTONE_VERB[m.type];
    if (verb) parts.push(`Milestone “${m.title}” ${verb}.`);
  }
  return parts.length > 0 ? parts.join(" ") : "Tidak ada perubahan minggu ini";
}

function chips(summary: Summary): string[] {
  const submitted = summary.milestones.filter((m) => m.type === "milestone_submitted").length;
  return [
    summary.tasks_done > 0 && `${summary.tasks_done} task selesai`,
    summary.files_added > 0 && `${summary.files_added} file baru`,
    submitted > 0 && `${submitted} milestone diajukan`,
  ].filter((c): c is string => !!c);
}

function NoteMenu({ noteId }: { noteId: string }) {
  const { openModal } = useModalParam(MODES);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-10 shrink-0"
          aria-label="Kelola catatan"
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem className="min-h-10" onSelect={() => openModal(NOTE_FORM_MODAL, noteId)}>
          Ubah
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          className="min-h-10"
          onSelect={() => openModal(NOTE_DELETE_MODAL, noteId)}
        >
          Hapus
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Note({ note }: { note: NoteItem }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <Avatar>
        <AvatarFallback>{initials(note.author_name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="text-sm break-words text-muted-foreground">
          <span className="font-semibold text-foreground">{note.author_name}</span>
          {` · ${note.author_role} · ${relativeTime(note.created_at)}`}
        </p>
        <p className="break-words whitespace-pre-line">{note.body}</p>
      </div>
      {note.can_edit && (
        <Can perm="project:manage">
          <NoteMenu noteId={note.id} />
        </Can>
      )}
    </div>
  );
}

/** "Update minggu ini": the last 7 days of PM notes above the latest automatic summary. */
export function LatestUpdateCard({ projectId }: { projectId: string }) {
  const { data: update, isLoading: updateLoading } = useLatestUpdate(projectId);
  const { data: noteList, isLoading: notesLoading } = useNotes(projectId);
  const { openModal } = useModalParam(MODES);

  if (updateLoading || notesLoading) {
    return <Skeleton data-testid="latest-update-skeleton" className="h-40 w-full rounded-2xl" />;
  }
  const since = Date.now() - WEEK_MS;
  const notes = (noteList?.items ?? [])
    .filter((n) => new Date(n.created_at).getTime() >= since)
    .sort((x, y) => new Date(y.created_at).getTime() - new Date(x.created_at).getTime());
  if (!update && notes.length === 0) return null;
  const chipList = update ? chips(update.summary) : [];
  const range = update ? formatWeekRange(update.week_start) : null;

  return (
    <section className="min-w-0 space-y-4 rounded-2xl border bg-card p-5 md:p-6">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Update minggu ini</h2>
        <div className="flex items-center gap-3">
          {notes.length === 0 && range && (
            <span className="text-sm text-muted-foreground">{range}</span>
          )}
          <Can perm="project:manage">
            <Button
              variant="outline"
              className="min-h-10"
              onClick={() => openModal(NOTE_FORM_MODAL)}
            >
              <Pencil />
              Tulis catatan
            </Button>
          </Can>
        </div>
      </div>

      {notes.length > 0 && (
        <div className="space-y-4">
          {notes.map((note) => (
            <Note key={note.id} note={note} />
          ))}
        </div>
      )}

      {update && (
        <div className="min-w-0 space-y-1">
          <p className={CAPTION}>
            {notes.length > 0 ? `Ringkasan otomatis · ${range}` : "Ringkasan otomatis"}
          </p>
          <p className="break-words">{summarySentence(update.summary)}</p>
        </div>
      )}

      {chipList.length > 0 && (
        <ul className="flex flex-wrap gap-2 border-t pt-4">
          {chipList.map((chip) => (
            <li key={chip} className="rounded-lg bg-muted/60 px-3 py-1 text-sm">
              {chip}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
