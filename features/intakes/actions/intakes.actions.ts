"use server";

import { ApiError } from "@mono/auth";
import type { IntakeStatus } from "@/features/intake/schema";
import { downloadResponseSchema } from "@/features/project-detail/schema";
import { apiClient } from "@/lib/session";
import {
  type ApproveResult,
  approveResponseSchema,
  type CreatedLink,
  createdLinkResponseSchema,
  emptyResponseSchema,
  type IntakeCounts,
  type IntakeDetail,
  type IntakeLinks,
  type IntakeSummary,
  type InviteFormValues,
  intakeDetailResponseSchema,
  intakeLinksResponseSchema,
  intakeListResponseSchema,
} from "../schema";

export type ApproveBody = {
  code: string;
  name: string;
  template_id?: string;
  pm_name?: string;
  pm_email?: string;
  pm_phone?: string;
  start_date?: string;
  target_date?: string;
  create_client_account: boolean;
};

export async function listIntakesAction(
  status?: IntakeStatus
): Promise<{ items: IntakeSummary[]; counts: IntakeCounts }> {
  const res = await apiClient(
    "/v1/intakes",
    { method: "GET", params: status ? { status } : undefined },
    intakeListResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function getIntakeDetailAction(id: string): Promise<IntakeDetail> {
  const res = await apiClient(`/v1/intakes/${id}`, { method: "GET" }, intakeDetailResponseSchema);
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function getIntakeFileUrlAction(id: string, fileId: string): Promise<string> {
  const res = await apiClient(
    `/v1/intakes/${id}/files/${fileId}/download`,
    { method: "GET" },
    downloadResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data.url;
}

export async function listIntakeLinksAction(): Promise<IntakeLinks> {
  const res = await apiClient("/v1/intake-links", { method: "GET" }, intakeLinksResponseSchema);
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

/** Creates (or rotates, for `public`) a link. The token is in this response only. */
export async function createIntakeLinkAction(
  body: { kind: "public" } | ({ kind: "invite" } & InviteFormValues)
): Promise<CreatedLink> {
  const payload =
    body.kind === "public"
      ? body
      : {
          kind: "invite",
          label: body.label,
          ...(body.company_name && { company_name: body.company_name }),
          ...(body.contact_name && { contact_name: body.contact_name }),
          ...(body.contact_email && { contact_email: body.contact_email }),
        };
  const res = await apiClient(
    "/v1/intake-links",
    { method: "POST", body: JSON.stringify(payload) },
    createdLinkResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function rejectIntakeAction(id: string, reason: string): Promise<void> {
  const res = await apiClient(
    `/v1/intakes/${id}/reject`,
    { method: "POST", body: JSON.stringify({ reason }) },
    emptyResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
}

export async function approveIntakeAction(id: string, body: ApproveBody): Promise<ApproveResult> {
  const res = await apiClient(
    `/v1/intakes/${id}/approve`,
    { method: "POST", body: JSON.stringify(body) },
    approveResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}
