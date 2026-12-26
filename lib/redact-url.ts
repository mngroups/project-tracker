/** Hides the secret token of the public intake form and pay link from API client logs. */
export const redactUrl = (url: string): string =>
  url.replace(/\/v1\/(intake|pay)\/[^/?#]+/, "/v1/$1/:token");
