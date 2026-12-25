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
  disconnectPaymentGatewayAction,
  draftInvoiceAction,
  getBillingProfileAction,
  getInvoiceAction,
  getPaymentGatewayAction,
  getProjectBillingAction,
  issueInvoiceAction,
  listLetterheadsAction,
  listSlipsAction,
  markSlipReceivedAction,
  presignLetterheadAction,
  putBillingProfileAction,
  putLetterheadAction,
  putPaymentGatewayAction,
  putProjectBillingAction,
  removePaymentAction,
  rotatePayLinkAction,
  setInvoicePph23Action,
  setLetterheadLayoutAction,
  unmarkSlipAction,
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
  PaymentGatewayBody,
  PresetBody,
  ProjectBillingBody,
  SlipParams,
  TermBody,
} from "../schema";

export const BILLING_KEY = (projectId: string) => ["billing", projectId] as const;
export const INVOICE_KEY = (id: string) => ["invoice", id] as const;
export const BILLING_PROFILE_KEY = ["billing-profile"] as const;
export const LETTERHEADS_KEY = ["letterheads"] as const;
export const PAYMENT_GATEWAY_KEY = ["payment-gateway"] as const;
export const SLIPS_KEY = ["pph23-slips"] as const;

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

/** The org's bukti potong, a page at a time. */
export function useSlips(params: SlipParams) {
  return useQuery({
    queryKey: [...SLIPS_KEY, params],
    queryFn: () => listSlipsAction(params),
    staleTime: 0,
    placeholderData: (prev) => prev,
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
      mutationFn: async (body: ProjectBillingBody) =>
        unwrapServerAction(await putProjectBillingAction(projectId, body)),
      onSuccess: done("Pengaturan pembayaran disimpan"),
      onError,
    }),
    applyPreset: useMutation({
      mutationFn: async (body: PresetBody) =>
        unwrapServerAction(await applyPresetAction(projectId, body)),
      onSuccess: done("Skema pembayaran disimpan"),
      onError,
    }),
    createTerm: useMutation({
      mutationFn: async (body: TermBody) =>
        unwrapServerAction(await createTermAction(projectId, body)),
      onSuccess: done("Termin ditambahkan"),
      onError,
    }),
    updateTerm: useMutation({
      mutationFn: async ({ termId, body }: { termId: string; body: Partial<TermBody> }) =>
        unwrapServerAction(await updateTermAction(projectId, termId, body)),
      onSuccess: done("Termin diperbarui"),
      onError,
    }),
    deleteTerm: useMutation({
      mutationFn: async (termId: string) =>
        unwrapServerAction(await deleteTermAction(projectId, termId)),
      onSuccess: done("Termin dihapus"),
      onError,
    }),
    draftInvoice: useMutation({
      mutationFn: async (termId: string) =>
        unwrapServerAction(await draftInvoiceAction(projectId, termId)),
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
      qc.invalidateQueries({ queryKey: SLIPS_KEY }),
    ]);
    toast.success(message);
  };

  return {
    update: useMutation({
      mutationFn: async (body: InvoiceUpdateBody) =>
        unwrapServerAction(await updateInvoiceAction(invoiceId, body)),
      onSuccess: done("Draf invoice disimpan"),
      onError,
    }),
    issue: useMutation({
      mutationFn: async (issueDate?: string) =>
        unwrapServerAction(await issueInvoiceAction(invoiceId, issueDate)),
      onSuccess: done("Invoice diterbitkan"),
      onError,
    }),
    voidInvoice: useMutation({
      mutationFn: async () => unwrapServerAction(await voidInvoiceAction(invoiceId)),
      onSuccess: done("Invoice dibatalkan"),
      onError,
    }),
    addPayment: useMutation({
      mutationFn: async (body: PaymentBody) =>
        unwrapServerAction(await addPaymentAction(invoiceId, body)),
      onSuccess: done("Pembayaran dicatat"),
      onError,
    }),
    removePayment: useMutation({
      mutationFn: async ({ paymentId, reason }: { paymentId: string; reason?: string }) =>
        unwrapServerAction(await removePaymentAction(invoiceId, paymentId, reason)),
      onSuccess: done("Pembayaran dihapus"),
      onError,
    }),
    setPph23: useMutation({
      mutationFn: async (enabled: boolean) =>
        unwrapServerAction(await setInvoicePph23Action(invoiceId, enabled)),
      onSuccess: done("Pengaturan PPh 23 disimpan"),
      onError,
    }),
    rotatePayLink: useMutation({
      mutationFn: async () => unwrapServerAction(await rotatePayLinkAction(invoiceId)),
      onSuccess: done("Link bayar dibuat ulang"),
      onError,
    }),
    markSlip: useMutation({
      mutationFn: async ({
        paymentId,
        attachmentId,
      }: {
        paymentId: string;
        attachmentId?: string;
      }) => unwrapServerAction(await markSlipReceivedAction(invoiceId, paymentId, attachmentId)),
      onSuccess: done("Bukti potong ditandai diterima"),
      onError,
    }),
    unmarkSlip: useMutation({
      mutationFn: async (paymentId: string) =>
        unwrapServerAction(await unmarkSlipAction(invoiceId, paymentId)),
      onSuccess: done("Tanda bukti potong dibatalkan"),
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
      unwrapServerAction(await putProjectBillingAction(projectId, settings));
      return unwrapServerAction(await applyPresetAction(projectId, preset));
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
    mutationFn: async (body: BillingProfile) =>
      unwrapServerAction(await putBillingProfileAction(body)),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: BILLING_PROFILE_KEY });
      toast.success("Profil penagihan disimpan");
    },
    onError,
  });
}

export function usePaymentGateway() {
  return useQuery({ queryKey: PAYMENT_GATEWAY_KEY, queryFn: () => getPaymentGatewayAction() });
}

/** Connect, replace or disconnect Midtrans; open invoices may gain or lose their pay link. */
export function usePaymentGatewayMutations() {
  const qc = useQueryClient();
  const done = (message: string) => async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: PAYMENT_GATEWAY_KEY }),
      qc.invalidateQueries({ queryKey: ["invoice"] }),
    ]);
    toast.success(message);
  };
  return {
    save: useMutation({
      mutationFn: async (body: PaymentGatewayBody) =>
        unwrapServerAction(await putPaymentGatewayAction(body)),
      onSuccess: done("Akun Midtrans disimpan"),
      onError,
    }),
    disconnect: useMutation({
      mutationFn: async () => unwrapServerAction(await disconnectPaymentGatewayAction()),
      onSuccess: done("Akun Midtrans diputuskan"),
      onError,
    }),
  };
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
      mutationFn: async (body: Parameters<typeof putLetterheadAction>[0]) =>
        unwrapServerAction(await putLetterheadAction(body)),
      onSuccess: done("Template dokumen disimpan"),
      onError,
    }),
    setLayout: useMutation({
      mutationFn: async ({ id, layout }: { id: string; layout: LetterheadLayout }) =>
        unwrapServerAction(await setLetterheadLayoutAction(id, layout)),
      onSuccess: done("Tata letak disimpan"),
      onError,
    }),
    remove: useMutation({
      mutationFn: async (id: string) => unwrapServerAction(await deleteLetterheadAction(id)),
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
      return unwrapServerAction(
        await putLetterheadAction({ s3_key: target.s3_key, width, height, layout })
      );
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: LETTERHEADS_KEY });
      toast.success("Template dokumen disimpan");
    },
  });
}
