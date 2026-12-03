/** The URL when it is http(s), else null: user-entered links must never render as `javascript:` etc. */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

export const EXTERNAL_LINK = { target: "_blank", rel: "noreferrer noopener" } as const;
