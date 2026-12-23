"use server";

import { ApiError, throwIfFail, wrapServerAction } from "@mono/auth";
import { apiClient } from "@/lib/session";
import {
  type LeadFilters,
  type LeadSummary,
  leadCreatedResponseSchema,
  leadListResponseSchema,
} from "../schema";

export type CreateLeadBody = {
  name: string;
  business_name?: string;
  whatsapp?: string;
  email?: string;
  source: string;
  services?: string[];
  platform?: string | null;
  next_follow_up_on?: string | null;
};

export async function listLeadsAction(filters: LeadFilters = {}): Promise<LeadSummary[]> {
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) as Record<
    string,
    string
  >;
  const res = await apiClient(
    "/v1/leads",
    { method: "GET", params: Object.keys(params).length ? params : undefined },
    leadListResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data.items;
}

export async function createLeadAction(body: CreateLeadBody) {
  return wrapServerAction(async () => {
    const res = await apiClient(
      "/v1/leads",
      { method: "POST", body: JSON.stringify(body) },
      leadCreatedResponseSchema
    );
    throwIfFail(res);
    return res.data;
  });
}
