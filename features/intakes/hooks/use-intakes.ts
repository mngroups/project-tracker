"use client";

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
import type { InviteFormValues } from "../schema";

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
    mutationFn: (values: InviteFormValues) => createIntakeLinkAction({ kind: "invite", ...values }),
    onSuccess: () => qc.invalidateQueries({ queryKey: INTAKES_KEY }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useRotatePublicLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => createIntakeLinkAction({ kind: "public" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...INTAKES_KEY, "links"] }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useRejectIntake(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) => rejectIntakeAction(id, reason),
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
    mutationFn: (body: ApproveBody) => approveIntakeAction(id, body),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: INTAKES_KEY }),
        qc.invalidateQueries({ queryKey: PROJECTS_KEY }),
        qc.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
      ]),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}
