import { ApiError } from "@mono/auth";
import { getErrorMessage } from "@mono/utils";

export const NOT_FOUND_COPY = "Link tidak ditemukan";
export const GONE_COPY = "Link sudah tidak berlaku. Minta link baru kepada tim kami.";
export const RATE_LIMIT_COPY = "Terlalu banyak percobaan, coba lagi sebentar lagi.";

/** Indonesian copy for the public form's failures; other errors keep the BE's message. */
export function intakeErrorCopy(error: unknown): string {
  const status = error instanceof ApiError ? error.status : undefined;
  if (status === 404) return NOT_FOUND_COPY;
  if (status === 410) return GONE_COPY;
  if (status === 429) return RATE_LIMIT_COPY;
  return getErrorMessage(error);
}

export const isLinkDead = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 410);
