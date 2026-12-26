"use server";

import {
  ApiError,
  apiEnvelope,
  presignResponseSchema,
  throwIfFail,
  toUploadTarget,
  wrapServerAction,
} from "@mono/auth";
import type { z } from "zod";
import { apiClient } from "@/lib/session";

import {
  type BillingProfile,
  emptyResponseSchema,
  type InvoiceDetail,
  type InvoiceUpdateBody,
  invoiceResponseSchema,
  type Letterhead,
  type LetterheadLayout,
  letterheadListResponseSchema,
  letterheadResponseSchema,
  type PaymentBody,
  type PaymentGateway,
  type PaymentGatewayBody,
  type PresetBody,
  type ProjectBilling,
  type ProjectBillingBody,
  paymentGatewayResponseSchema,
  profileResponseSchema,
  projectBillingResponseSchema,
  type SlipList,
  type SlipParams,
  slipListResponseSchema,
  type TermBody,
} from "../schema";

type Envelope<T> = z.ZodType<
  { success: true; data: T } | { success: false; message: string; code: number }
>;

async function call<T>(path: string, method: string, schema: unknown, body?: unknown): Promise<T> {
  const res = await apiClient(
    path,
    { method, ...(body !== undefined && { body: JSON.stringify(body) }) },
    schema as Envelope<T>
  );
  if (!res.success) throw new ApiError(res.message, res.code, res.code);
  return res.data as T;
}

/**
 * Mutations return a result instead of throwing: in production Next.js replaces a thrown server
 * action error with a bare 500, which would hide the API's Indonesian message (hooks unwrap it).
 * Reads still throw, for React Query's error state.
 */
const mutate = <T>(path: string, method: string, schema: unknown, body?: unknown) =>
  wrapServerAction(() => call<T>(path, method, schema, body));

const billing = (path: string, method: string, body?: unknown) =>
  mutate<ProjectBilling>(path, method, projectBillingResponseSchema, body);
const invoice = (path: string, method: string, body?: unknown) =>
  mutate<InvoiceDetail>(path, method, invoiceResponseSchema, body);

export async function getProjectBillingAction(projectId: string) {
  return call<ProjectBilling>(
    `/v1/projects/${projectId}/billing`,
    "GET",
    projectBillingResponseSchema
  );
}
export async function putProjectBillingAction(projectId: string, body: ProjectBillingBody) {
  return billing(`/v1/projects/${projectId}/billing`, "PUT", body);
}
export async function applyPresetAction(projectId: string, body: PresetBody) {
  return billing(`/v1/projects/${projectId}/billing/preset`, "POST", body);
}
export async function createTermAction(projectId: string, body: TermBody) {
  return billing(`/v1/projects/${projectId}/payment-terms`, "POST", body);
}
export async function updateTermAction(projectId: string, termId: string, body: Partial<TermBody>) {
  return billing(`/v1/projects/${projectId}/payment-terms/${termId}`, "PATCH", body);
}
export async function deleteTermAction(projectId: string, termId: string) {
  return billing(`/v1/projects/${projectId}/payment-terms/${termId}`, "DELETE");
}
export async function draftInvoiceAction(projectId: string, termId: string) {
  return invoice(`/v1/projects/${projectId}/payment-terms/${termId}/invoice`, "POST");
}

export async function getInvoiceAction(id: string) {
  return call<InvoiceDetail>(`/v1/invoices/${id}`, "GET", invoiceResponseSchema);
}
export async function updateInvoiceAction(id: string, body: InvoiceUpdateBody) {
  return invoice(`/v1/invoices/${id}`, "PATCH", body);
}
export async function issueInvoiceAction(id: string, issueDate?: string) {
  return invoice(`/v1/invoices/${id}/issue`, "POST", issueDate ? { issue_date: issueDate } : {});
}
export async function voidInvoiceAction(id: string) {
  return invoice(`/v1/invoices/${id}/void`, "POST");
}
export async function addPaymentAction(id: string, body: PaymentBody) {
  return invoice(`/v1/invoices/${id}/payments`, "POST", body);
}
/** `reason` is required for an online (Midtrans) payment; a manual one is deleted without a body. */
export async function removePaymentAction(id: string, paymentId: string, reason?: string) {
  return invoice(
    `/v1/invoices/${id}/payments/${paymentId}`,
    "DELETE",
    reason ? { reason } : undefined
  );
}
export async function setInvoicePph23Action(id: string, enabled: boolean) {
  return invoice(`/v1/invoices/${id}/pph23`, "PATCH", { enabled });
}
export async function rotatePayLinkAction(id: string) {
  return invoice(`/v1/invoices/${id}/pay-link/rotate`, "POST");
}
export async function markSlipReceivedAction(id: string, paymentId: string, attachmentId?: string) {
  return invoice(
    `/v1/invoices/${id}/payments/${paymentId}/pph23-slip`,
    "POST",
    attachmentId ? { attachment_id: attachmentId } : undefined
  );
}
export async function unmarkSlipAction(id: string, paymentId: string) {
  return invoice(`/v1/invoices/${id}/payments/${paymentId}/pph23-slip`, "DELETE");
}

export async function listSlipsAction(params: SlipParams) {
  const query = new URLSearchParams({ status: params.status, page: String(params.page) });
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  return call<SlipList>(`/v1/pph23-slips?${query}`, "GET", slipListResponseSchema);
}

export async function getPaymentGatewayAction() {
  return call<PaymentGateway>("/v1/payment-gateway", "GET", paymentGatewayResponseSchema);
}
export async function putPaymentGatewayAction(body: PaymentGatewayBody) {
  return mutate<PaymentGateway>("/v1/payment-gateway", "PUT", paymentGatewayResponseSchema, body);
}
export async function disconnectPaymentGatewayAction() {
  return mutate<PaymentGateway>("/v1/payment-gateway", "DELETE", paymentGatewayResponseSchema);
}

export async function getBillingProfileAction() {
  return call<BillingProfile | null>("/v1/billing-profile", "GET", profileResponseSchema);
}
export async function putBillingProfileAction(body: BillingProfile) {
  return mutate<BillingProfile>("/v1/billing-profile", "PUT", profileResponseSchema, body);
}

export async function listLetterheadsAction() {
  return call<Letterhead[]>("/v1/letterheads", "GET", letterheadListResponseSchema);
}
export async function putLetterheadAction(body: {
  s3_key: string;
  width: number;
  height: number;
  layout: LetterheadLayout;
}) {
  return mutate<Letterhead>("/v1/letterheads", "PUT", letterheadResponseSchema, {
    doc_type: null,
    ...body,
  });
}
export async function setLetterheadLayoutAction(id: string, layout: LetterheadLayout) {
  return mutate<Letterhead>(`/v1/letterheads/${id}/layout`, "PATCH", letterheadResponseSchema, {
    layout,
  });
}
export async function deleteLetterheadAction(id: string) {
  return mutate<null>(`/v1/letterheads/${id}`, "DELETE", emptyResponseSchema);
}

const presignSchema = apiEnvelope(presignResponseSchema);
/** Presigns the letterhead upload; `s3_key` rides along for the save. */
export async function presignLetterheadAction(file: {
  filename: string;
  content_type: string;
  size: number;
}) {
  return wrapServerAction(async () => {
    const res = throwIfFail(
      await apiClient(
        "/v1/letterheads/presign",
        { method: "POST", body: JSON.stringify(file) },
        presignSchema
      )
    );
    return { ...toUploadTarget(res.data), s3_key: res.data.s3_key ?? "" };
  });
}
