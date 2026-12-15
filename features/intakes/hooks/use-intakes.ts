"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { IntakeStatus } from "@/features/intake/schema";
import { PROJECTS_KEY } from "@/features/projects/hooks/use-projects";
import { toast } from "@/lib/toast";

import {
  type ApproveBody,
  approveIntakeAction,
  createIntakeLinkAction,
  getIntakeDetailAction,
  listIntakeLinksAction,
  listIntakesAction,
  rejectIntakeAction,
} from "../actions/intakes.actions";
import type { InviteFormValues, OrgLinkKind } from "../schema";

export const INTAKES_KEY = ["intakes"] as const;
const NOTIFICATIONS_KEY = ["notifications"] as const;

export function useIntakes(status: IntakeStatus) {
  return useQuery({
    queryKey: [...INTAKES_KEY, "list", status],
    queryFn: () => listIntakesAction(status),
    staleTime: 0,
    placeholderData: (prev) => prev,
  });
}

export function useIntakeDetail(id: string) {
  return useQuery({
    queryKey: [...INTAKES_KEY, "detail", id],
    queryFn: () => getIntakeDetailAction(id),
  });
}

export function useIntakeLinks(enabled: boolean) {
  return useQuery({
    queryKey: [...INTAKES_KEY, "links"],
    queryFn: () => listIntakeLinksAction(),
    enabled,
  });
}

export function useCreateInviteLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: InviteFormValues) =>
      unwrapServerAction(await createIntakeLinkAction({ kind: "invite", ...values })),
    onSuccess: () => qc.invalidateQueries({ queryKey: INTAKES_KEY }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useRotateOrgLink(kind: OrgLinkKind) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => unwrapServerAction(await createIntakeLinkAction({ kind })),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...INTAKES_KEY, "links"] }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useRejectIntake(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (reason: string) => unwrapServerAction(await rejectIntakeAction(id, reason)),
    onSuccess: () => {
      toast.success("Calon project ditolak");
      return Promise.all([
        qc.invalidateQueries({ queryKey: INTAKES_KEY }),
        qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
      ]);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useApproveIntake(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: ApproveBody) =>
      unwrapServerAction(await approveIntakeAction(id, body)),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: INTAKES_KEY }),
        qc.invalidateQueries({ queryKey: PROJECTS_KEY }),
        qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
      ]),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}
