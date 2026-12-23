"use client";

import { unwrapServerAction } from "@mono/auth";
import { useMutation, useQuery } from "@tanstack/react-query";

import {
  commitIntakeFileAction,
  getIntakeAction,
  getSlotsAction,
  saveIntakeDraftAction,
  submitIntakeAction,
} from "../actions/intake.actions";
import type { Answers } from "../schema";

export const INTAKE_KEY = ["intake"] as const;

export function useIntakeLink(token: string) {
  return useQuery({
    queryKey: [...INTAKE_KEY, token],
    queryFn: async () => unwrapServerAction(await getIntakeAction(token)),
    // A dead link will not come back, and the BE rate limit is low: never retry or refocus-refetch.
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

/** A failed fetch is not retried: the form falls back to day/time preferences. */
export function useIntakeSlots(token: string, enabled: boolean) {
  return useQuery({
    queryKey: [...INTAKE_KEY, token, "slots"],
    queryFn: async () => unwrapServerAction(await getSlotsAction(token)),
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function useSaveIntakeDraft(token: string) {
  return useMutation({
    mutationFn: async (answers: Answers) =>
      unwrapServerAction(await saveIntakeDraftAction(token, answers)),
  });
}

export function useSubmitIntake(token: string) {
  return useMutation({
    mutationFn: async ({
      answers,
      website,
      formVersion,
    }: {
      answers: Answers;
      website: string;
      formVersion?: string;
    }) => unwrapServerAction(await submitIntakeAction(token, answers, website, formVersion)),
  });
}

export function useCommitIntakeFile(token: string) {
  return useMutation({
    mutationFn: async (body: { upload_uuid: string; s3_key: string; file_name: string }) =>
      unwrapServerAction(await commitIntakeFileAction(token, body)),
  });
}
