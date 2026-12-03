/** Hides the secret token of the public intake form from API client logs. */
export const redactUrl = (url: string): string =>
  url.replace(/\/v1\/intake\/[^/?#]+/, "/v1/intake/:token");
