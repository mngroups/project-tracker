"use client";

import { getErrorMessage } from "@mono/utils";
import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { HOME_KEY } from "@/features/home/hooks/use-home";
import { NOTIFICATIONS_KEY } from "@/features/notifications/hooks/use-notifications";
import { PROJECTS_KEY } from "@/features/projects/hooks/use-projects";
import { toast } from "@/lib/toast";

import {
  createUatAction,
  getUatAction,
  getUatCalendarAction,
  setScenarioResultAction,
  updateUatAction,
} from "../actions/uat.actions";
import type { UatInput } from "../schema";

const detailKey = (projectId: string) => [...PROJECTS_KEY, "detail", projectId] as const;
export const UAT_KEY = (projectId: string, milestoneId: string) =>
  [...detailKey(projectId), "uat", milestoneId] as const;

export const useUat = (projectId: string, milestoneId: string, enabled = true) =>
  useQuery({
    queryKey: UAT_KEY(projectId, milestoneId),
    queryFn: () => getUatAction(projectId, milestoneId),
    enabled,
  });

/** The detail key is the prefix of the UAT key, so one invalidation refreshes both. */
const refresh = (qc: QueryClient, projectId: string) =>
  Promise.all([
    qc.invalidateQueries({ queryKey: detailKey(projectId) }),
    qc.invalidateQueries({ queryKey: PROJECTS_KEY }),
    qc.invalidateQueries({ queryKey: HOME_KEY }),
    qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  ]);

/** A 409 means the session closed meanwhile: show the BE's message and refetch. */
function useUatMutation<V>(
  projectId: string,
  mutationFn: (values: V) => Promise<unknown>,
  successMessage?: string
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      if (successMessage) toast.success(successMessage);
      return refresh(qc, projectId);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      return refresh(qc, projectId);
    },
  });
}

export const useCreateUat = (projectId: string) =>
  useUatMutation(
    projectId,
    (v: { milestoneId: string; input: UatInput }) =>
      createUatAction(projectId, v.milestoneId, v.input),
    "UAT dijadwalkan dan diajukan ke klien"
  );

export const useUpdateUat = (projectId: string) =>
  useUatMutation(
    projectId,
    (v: { sessionId: string; input: UatInput }) => updateUatAction(projectId, v.sessionId, v.input),
    "Sesi UAT diperbarui"
  );

export const useSetScenarioResult = (projectId: string) =>
  useUatMutation(
    projectId,
    (v: { sessionId: string; scenarioId: string; result: "passed" | "failed"; note?: string }) =>
      setScenarioResultAction(projectId, v.sessionId, v.scenarioId, {
        result: v.result,
        note: v.note,
      })
  );

/** Fetches the `.ics` text through the Server Action and saves it as a file. */
export function useDownloadIcs(projectId: string) {
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const file = await getUatCalendarAction(projectId, sessionId);
      const url = URL.createObjectURL(new Blob([file.content], { type: "text/calendar" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = file.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}
