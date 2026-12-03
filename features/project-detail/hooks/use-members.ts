"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import { addMemberAction, listMembersAction, removeMemberAction } from "../actions/members.actions";

export const MEMBERS_KEY = (projectId: string) =>
  ["projects", "detail", projectId, "members"] as const;

export const useMembers = (projectId: string) =>
  useQuery({ queryKey: MEMBERS_KEY(projectId), queryFn: () => listMembersAction(projectId) });

export function useAddMember(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { name: string; email: string }) =>
      unwrapServerAction(await addMemberAction(projectId, body)),
    onSuccess: () => qc.invalidateQueries({ queryKey: MEMBERS_KEY(projectId) }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useRemoveMember(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) =>
      unwrapServerAction(await removeMemberAction(projectId, userId)),
    onSuccess: () => {
      toast.success("Akses klien dicabut");
      return qc.invalidateQueries({ queryKey: MEMBERS_KEY(projectId) });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}
