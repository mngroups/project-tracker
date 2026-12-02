"use server";

import { ApiError } from "@mono/auth";
import { apiClient } from "@/lib/session";

import {
  archiveProjectResponseSchema,
  NO_TEMPLATE,
  type Project,
  type ProjectFormValues,
  type ProjectList,
  type ProjectListParams,
  type ProjectSummary,
  type ProjectTemplate,
  projectListResponseSchema,
  projectResponseSchema,
  projectSummaryResponseSchema,
  projectTemplatesResponseSchema,
} from "../schema";

const toBody = (values: ProjectFormValues) =>
  JSON.stringify({
    ...values,
    start_date: values.start_date || null,
    target_date: values.target_date || null,
    // Omitted (undefined) leaves the PM untouched; "" clears it.
    pm_name: values.pm_name === undefined ? undefined : values.pm_name.trim() || null,
    pm_email: values.pm_email === undefined ? undefined : values.pm_email.trim() || null,
    pm_phone: values.pm_phone === undefined ? undefined : values.pm_phone.trim() || null,
    staging_url: values.staging_url === undefined ? undefined : values.staging_url.trim() || null,
    staging_version:
      values.staging_version === undefined ? undefined : values.staging_version.trim() || null,
    template_id:
      values.template_id && values.template_id !== NO_TEMPLATE ? values.template_id : undefined,
  });

export async function listProjectsAction(params: ProjectListParams): Promise<ProjectList> {
  const res = await apiClient(
    "/v1/projects",
    { method: "GET", params: params as unknown as Record<string, unknown> },
    projectListResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function getProjectSummaryAction(): Promise<ProjectSummary> {
  const res = await apiClient(
    "/v1/projects/summary",
    { method: "GET" },
    projectSummaryResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function getProjectAction(id: string): Promise<Project> {
  const res = await apiClient(`/v1/projects/${id}`, { method: "GET" }, projectResponseSchema);
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function createProjectAction(values: ProjectFormValues): Promise<Project> {
  const res = await apiClient(
    "/v1/projects",
    { method: "POST", body: toBody(values) },
    projectResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function updateProjectAction(id: string, values: ProjectFormValues): Promise<Project> {
  const res = await apiClient(
    `/v1/projects/${id}`,
    { method: "PATCH", body: toBody(values) },
    projectResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}

export async function archiveProjectAction(id: string): Promise<void> {
  const res = await apiClient(
    `/v1/projects/${id}`,
    { method: "DELETE" },
    archiveProjectResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
}

export async function listProjectTemplatesAction(): Promise<ProjectTemplate[]> {
  const res = await apiClient(
    "/v1/project-templates",
    { method: "GET" },
    projectTemplatesResponseSchema
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data;
}
