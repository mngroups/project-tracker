"use client";

import { unwrapServerAction } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";

import { type CreateLeadBody, createLeadAction, listLeadsAction } from "../actions/leads.actions";
import type { LeadFilters } from "../schema";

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
