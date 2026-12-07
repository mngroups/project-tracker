"use client";

import { unwrapServerAction } from "@mono/auth";
import { xhrTransport } from "@mono/hooks/upload";
import { getErrorMessage } from "@mono/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ACTIVITY_KEY } from "@/features/activity/hooks/use-activity";
import { toast } from "@/lib/toast";

import {
  addPaymentAction,
  applyPresetAction,
  createTermAction,
  deleteLetterheadAction,
  deleteTermAction,
  draftInvoiceAction,
  getBillingProfileAction,
  getInvoiceAction,
  getProjectBillingAction,
  issueInvoiceAction,
  listLetterheadsAction,
  presignLetterheadAction,
  putBillingProfileAction,
  putLetterheadAction,
  putProjectBillingAction,
  removePaymentAction,
  setLetterheadLayoutAction,
  updateInvoiceAction,
  updateTermAction,
  voidInvoiceAction,
} from "../actions/billing.actions";
import { normalizeLetterhead } from "../helpers/normalize-letterhead";
import type {
  BillingProfile,
  InvoiceUpdateBody,
  LetterheadLayout,
  PaymentBody,
  PresetBody,
  ProjectBillingBody,
  TermBody,
} from "../schema";

export const BILLING_KEY = (projectId: string) => ["billing", projectId] as const;
export const INVOICE_KEY = (id: string) => ["invoice", id] as const;
export const BILLING_PROFILE_KEY = ["billing-profile"] as const;
export const LETTERHEADS_KEY = ["letterheads"] as const;

const onError = (error: unknown) => toast.error(getErrorMessage(error));

export function useProjectBilling(projectId: string, enabled = true) {
  return useQuery({
    queryKey: BILLING_KEY(projectId),
    queryFn: () => getProjectBillingAction(projectId),
    enabled,
    staleTime: 30_000,
  });
}

export function useInvoice(id: string | null) {
  return useQuery({
    queryKey: INVOICE_KEY(id ?? ""),
    queryFn: () => getInvoiceAction(id as string),
    enabled: Boolean(id),
  });
}

/** Contract, scheme and term edits for one project; each refreshes the Pembayaran tab. */
export function useBillingMutations(projectId: string) {
  const qc = useQueryClient();
  const done = (message: string) => async () => {
    await qc.invalidateQueries({ queryKey: BILLING_KEY(projectId) });
    toast.success(message);
  };

  return {
    saveSettings: useMutation({
      mutationFn: (body: ProjectBillingBody) => putProjectBillingAction(projectId, body),
      onSuccess: done("Pengaturan pembayaran disimpan"),
      onError,
    }),
    applyPreset: useMutation({
      mutationFn: (body: PresetBody) => applyPresetAction(projectId, body),
      onSuccess: done("Skema pembayaran disimpan"),
      onError,
    }),
    createTerm: useMutation({
      mutationFn: (body: TermBody) => createTermAction(projectId, body),
      onSuccess: done("Termin ditambahkan"),
      onError,
    }),
    updateTerm: useMutation({
      mutationFn: ({ termId, body }: { termId: string; body: Partial<TermBody> }) =>
        updateTermAction(projectId, termId, body),
      onSuccess: done("Termin diperbarui"),
      onError,
    }),
    deleteTerm: useMutation({
      mutationFn: (termId: string) => deleteTermAction(projectId, termId),
      onSuccess: done("Termin dihapus"),
      onError,
    }),
    draftInvoice: useMutation({
      mutationFn: (termId: string) => draftInvoiceAction(projectId, termId),
      onSuccess: done("Draf invoice dibuat"),
      onError,
    }),
  };
}

/** One invoice's lifecycle; each change refreshes the invoice, its project's billing and activity. */
export function useInvoiceMutations(projectId: string, invoiceId: string) {
  const qc = useQueryClient();
  const done = (message: string) => async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: INVOICE_KEY(invoiceId) }),
      qc.invalidateQueries({ queryKey: BILLING_KEY(projectId) }),
      qc.invalidateQueries({ queryKey: ACTIVITY_KEY }),
    ]);
    toast.success(message);
  };

  return {
    update: useMutation({
      mutationFn: (body: InvoiceUpdateBody) => updateInvoiceAction(invoiceId, body),
      onSuccess: done("Draf invoice disimpan"),
      onError,
    }),
    issue: useMutation({
      mutationFn: (issueDate?: string) => issueInvoiceAction(invoiceId, issueDate),
      onSuccess: done("Invoice diterbitkan"),
      onError,
    }),
    voidInvoice: useMutation({
      mutationFn: () => voidInvoiceAction(invoiceId),
      onSuccess: done("Invoice dibatalkan"),
      onError,
    }),
    addPayment: useMutation({
      mutationFn: (body: PaymentBody) => addPaymentAction(invoiceId, body),
      onSuccess: done("Pembayaran dicatat"),
      onError,
    }),
    removePayment: useMutation({
      mutationFn: (paymentId: string) => removePaymentAction(invoiceId, paymentId),
      onSuccess: done("Pembayaran dihapus"),
      onError,
    }),
  };
}

/** Contract settings, then the scheme's terms: one save from the setup form. */
export function useBillingSetup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      projectId,
      settings,
      preset,
    }: {
      projectId: string;
      settings: ProjectBillingBody;
      preset: PresetBody;
    }) => {
      await putProjectBillingAction(projectId, settings);
      return applyPresetAction(projectId, preset);
    },
    onSuccess: async (_data, { projectId }) => {
      await qc.invalidateQueries({ queryKey: BILLING_KEY(projectId) });
      toast.success("Skema pembayaran disimpan");
    },
    onError,
  });
}

export function useBillingProfile() {
  return useQuery({ queryKey: BILLING_PROFILE_KEY, queryFn: () => getBillingProfileAction() });
}

export function useSaveBillingProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: BillingProfile) => putBillingProfileAction(body),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: BILLING_PROFILE_KEY });
      toast.success("Profil penagihan disimpan");
    },
    onError,
  });
}

export function useLetterheads() {
  return useQuery({ queryKey: LETTERHEADS_KEY, queryFn: () => listLetterheadsAction() });
}

export function useLetterheadMutations() {
  const qc = useQueryClient();
  const done = (message: string) => async () => {
    await qc.invalidateQueries({ queryKey: LETTERHEADS_KEY });
    toast.success(message);
  };
  return {
    put: useMutation({
      mutationFn: (body: Parameters<typeof putLetterheadAction>[0]) => putLetterheadAction(body),
      onSuccess: done("Template dokumen disimpan"),
      onError,
    }),
    setLayout: useMutation({
      mutationFn: ({ id, layout }: { id: string; layout: LetterheadLayout }) =>
        setLetterheadLayoutAction(id, layout),
      onSuccess: done("Tata letak disimpan"),
      onError,
    }),
    remove: useMutation({
      mutationFn: (id: string) => deleteLetterheadAction(id),
      onSuccess: done("Template dokumen dihapus"),
      onError,
    }),
  };
}

/**
 * Upload a letterhead: scale to A4 JPEG in the browser, presign, send to storage, then save.
 * Errors stay with the caller (shown inline), not toasted.
 */
export function useUploadLetterhead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, layout }: { file: File; layout: LetterheadLayout }) => {
      const { blob, width, height } = await normalizeLetterhead(file);
      const jpeg = new File([blob], "kop.jpg", { type: "image/jpeg" });
      const target = unwrapServerAction(
        await presignLetterheadAction({
          filename: jpeg.name,
          content_type: jpeg.type,
          size: jpeg.size,
        })
      );
      await xhrTransport(target, jpeg, {
        signal: new AbortController().signal,
        onProgress: () => {},
      });
      return putLetterheadAction({ s3_key: target.s3_key, width, height, layout });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: LETTERHEADS_KEY });
      toast.success("Template dokumen disimpan");
    },
  });
}
