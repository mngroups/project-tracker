"use client";

import { Can } from "@mono/auth/react";
import { useModalParam } from "@mono/hooks/next";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Skeleton,
} from "@mono/ui";
import { cn } from "@mono/utils";
import { MoreHorizontal, Pencil, Sparkles } from "lucide-react";

import { NameAvatar } from "@/components/name-avatar";
import { CAPTION } from "@/components/section-title";
import { relativeTime } from "@/features/activity/helpers/relative-time";
import { summaryChips, summarySentence } from "@/features/activity/helpers/weekly-summary";
import { useLatestUpdate, useNotes } from "@/features/activity/hooks/use-activity";
import type { NoteItem } from "@/features/activity/schema";
import { formatWeekRange } from "@/features/projects/helpers/format-date";

import { NOTE_DELETE_MODAL, NOTE_FORM_MODAL } from "./note-form-modal";

const MODES = [NOTE_FORM_MODAL, NOTE_DELETE_MODAL] as const;
const WEEK_MS = 7 * 24 * 3_600_000;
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
    <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 md:items-start">
      <NameAvatar name={note.author_name} size="sm" className="md:row-span-2 md:size-10" />
      <p className="min-w-0 text-sm break-words text-muted-foreground">
        <span className="font-semibold text-foreground">{note.author_name}</span>
        {` · ${note.author_role} · ${relativeTime(note.created_at)}`}
      </p>
      {note.can_edit ? (
        <Can perm="project:manage">
          <NoteMenu noteId={note.id} />
        </Can>
      ) : (
        <span />
      )}
      {/* Phones: the body takes the full card width under the avatar row. */}
      <p className="col-span-3 break-words whitespace-pre-line md:col-span-2 md:col-start-2">
        {note.body}
      </p>
    </div>
  );
}

/** "Kabar terbaru": the last 7 days of PM notes above the latest automatic weekly summary. */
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
  const chipList = update ? summaryChips(update.summary) : [];
  const range = update ? formatWeekRange(update.week_start) : null;

  return (
    <section className="min-w-0 space-y-4 rounded-2xl border bg-card p-5 shadow-xs md:p-6">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Kabar terbaru</h2>
        <div className="flex items-center gap-3">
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
        <div className="min-w-0 space-y-1 rounded-xl bg-muted/50 p-4">
          <p className={cn(CAPTION, "inline-flex items-center gap-1.5")}>
            <Sparkles className="size-3.5" aria-hidden />
            Ringkasan pekan {range}
          </p>
          <p className="break-words">{summarySentence(update.summary)}</p>
        </div>
      )}

      {chipList.length > 0 && (
        <ul className="flex flex-wrap gap-2 border-t pt-4">
          {chipList.map((chip) => (
            <li
              key={chip}
              className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
            >
              {chip}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
