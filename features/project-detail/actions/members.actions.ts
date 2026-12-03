"use server";

import { ApiError, apiEnvelope, throwIfFail, wrapServerAction } from "@mono/auth";
import { z } from "zod";
import { memberGrantSchema } from "@/features/intakes/schema";
import { apiClient } from "@/lib/session";

import { emptyResponseSchema, type Member, memberSchema } from "../schema";

const memberListResponseSchema = apiEnvelope(z.array(memberSchema));
const grantResponseSchema = apiEnvelope(memberGrantSchema);

export async function listMembersAction(projectId: string): Promise<Member[]> {
  const res = await apiClient(
    `/v1/projects/${projectId}/members`,
    { method: "GET" },
    memberListResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

/** Grants a client access; the temporary password (new accounts only) is in this response alone. */
export async function addMemberAction(projectId: string, body: { name: string; email: string }) {
  return wrapServerAction(async () => {
    const res = await apiClient(
      `/v1/projects/${projectId}/members`,
      { method: "POST", body: JSON.stringify(body) },
      grantResponseSchema
    );
    throwIfFail(res);
    return res.data;
  });
}

export async function removeMemberAction(projectId: string, userId: string) {
  return wrapServerAction(async () => {
    const res = await apiClient(
      `/v1/projects/${projectId}/members/${encodeURIComponent(userId)}`,
      { method: "DELETE" },
      emptyResponseSchema
    );
    throwIfFail(res);
  });
}
