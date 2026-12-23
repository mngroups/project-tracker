"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import {
  addLeadNoteAction,
  type CreateLeadBody,
  createLeadAction,
  getLeadAction,
  inviteLeadAction,
  listLeadsAction,
  takeOverLeadAction,
  updateLeadAction,
} from "../actions/leads.actions";
import type { LeadFilters, LeadNoteBody, LeadPatchBody } from "../schema";

export const LEADS_KEY = ["leads"] as const;

export function useLeads(filters: LeadFilters) {
  return useQuery({
    queryKey: [...LEADS_KEY, "list", filters],
    queryFn: () => listLeadsAction(filters),
    staleTime: 0,
    placeholderData: (prev) => prev,
  });
}

export function useCreateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateLeadBody) => unwrapServerAction(await createLeadAction(body)),
    onSuccess: () => qc.invalidateQueries({ queryKey: LEADS_KEY }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useLead(id: string) {
  return useQuery({ queryKey: [...LEADS_KEY, "detail", id], queryFn: () => getLeadAction(id) });
}

/** Mutations that answer with the fresh detail: write it into the cache, refresh the lists. */
function useDetailMutation<V>(id: string, run: (v: V) => ReturnType<typeof updateLeadAction>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: V) => unwrapServerAction(await run(v)),
    onSuccess: (detail) => {
      qc.setQueryData([...LEADS_KEY, "detail", id], detail);
      return qc.invalidateQueries({ queryKey: [...LEADS_KEY, "list"] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export const useUpdateLead = (id: string) =>
  useDetailMutation(id, (body: LeadPatchBody) => updateLeadAction(id, body));
export const useTakeOverLead = (id: string) =>
  useDetailMutation(id, (_?: undefined) => takeOverLeadAction(id));
export const useAddLeadNote = (id: string) =>
  useDetailMutation(id, (body: LeadNoteBody) => addLeadNoteAction(id, body));

export function useInviteLead(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => unwrapServerAction(await inviteLeadAction(id)),
    // The invite adds a history entry; the URL stays in the mutation data.
    onSuccess: () => qc.invalidateQueries({ queryKey: [...LEADS_KEY, "detail", id] }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}
