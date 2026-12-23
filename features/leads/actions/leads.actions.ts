"use server";

import { ApiError, throwIfFail, wrapServerAction } from "@mono/auth";
import { apiClient } from "@/lib/session";
import {
  type LeadDetail,
  type LeadFilters,
  type LeadNoteBody,
  type LeadPatchBody,
  type LeadSummary,
  leadCreatedResponseSchema,
  leadDetailResponseSchema,
  leadInviteResponseSchema,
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

export async function getLeadAction(id: string): Promise<LeadDetail> {
  const res = await apiClient(`/v1/leads/${id}`, { method: "GET" }, leadDetailResponseSchema);
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function updateLeadAction(id: string, body: LeadPatchBody) {
  return wrapServerAction(async () => {
    const res = await apiClient(
      `/v1/leads/${id}`,
      { method: "PATCH", body: JSON.stringify(body) },
      leadDetailResponseSchema
    );
    throwIfFail(res);
    return res.data;
  });
}

export async function takeOverLeadAction(id: string) {
  return wrapServerAction(async () => {
    const res = await apiClient(
      `/v1/leads/${id}/take-over`,
      { method: "POST" },
      leadDetailResponseSchema
    );
    throwIfFail(res);
    return res.data;
  });
}

export async function addLeadNoteAction(id: string, body: LeadNoteBody) {
  return wrapServerAction(async () => {
    const res = await apiClient(
      `/v1/leads/${id}/notes`,
      { method: "POST", body: JSON.stringify(body) },
      leadDetailResponseSchema
    );
    throwIfFail(res);
    return res.data;
  });
}

/** The raw token is in this response only; never cache it. */
export async function inviteLeadAction(id: string) {
  return wrapServerAction(async () => {
    const res = await apiClient(
      `/v1/leads/${id}/invite`,
      { method: "POST" },
      leadInviteResponseSchema
    );
    throwIfFail(res);
    return res.data;
  });
}
