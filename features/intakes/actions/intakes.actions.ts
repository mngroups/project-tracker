"use server";

import { ApiError, throwIfFail, wrapServerAction } from "@mono/auth";
import type { IntakeStatus } from "@/features/intake/schema";
import { downloadResponseSchema } from "@/features/project-detail/schema";
import { apiClient } from "@/lib/session";
import {
  approveResponseSchema,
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
  type OrgLinkKind,
} from "../schema";

export type ApproveBody = {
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

/** Creates (or replaces, for `public` and `website`) a link. The token is in this response only. */
export async function createIntakeLinkAction(
  body: { kind: OrgLinkKind } | ({ kind: "invite" } & InviteFormValues)
) {
  return wrapServerAction(async () => {
    const payload =
      body.kind !== "invite"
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
    throwIfFail(res);
    return res.data;
  });
}

export async function rejectIntakeAction(id: string, reason: string) {
  return wrapServerAction(async () => {
    const res = await apiClient(
      `/v1/intakes/${id}/reject`,
      { method: "POST", body: JSON.stringify({ reason }) },
      emptyResponseSchema
    );
    throwIfFail(res);
  });
}

export async function approveIntakeAction(id: string, body: ApproveBody) {
  return wrapServerAction(async () => {
    const res = await apiClient(
      `/v1/intakes/${id}/approve`,
      { method: "POST", body: JSON.stringify(body) },
      approveResponseSchema
    );
    throwIfFail(res);
    return res.data;
  });
}
