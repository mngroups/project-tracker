import "server-only";

import { getAccessToken } from "@/lib/session";

const SESSION_EXPIRED = "Sesi berakhir, muat ulang halaman";

const text = (status: number, message: string) =>
  new Response(message, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });

async function errorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { message?: unknown };
    if (typeof body.message === "string" && body.message) return body.message;
  } catch {
    // Not JSON: fall through to the generic copy.
  }
  return "Gagal memuat PDF";
}

/**
 * Streams a PDF from the API with the session's bearer token. A route handler is the only way a
 * browser can download binary from the API: Server Actions return JSON, and the token never
 * leaves the server.
 */
export async function proxyPdf(
  path: string,
  init: { method?: "GET" | "POST"; body?: string } = {}
): Promise<Response> {
  const token = await getAccessToken();
  if (!token) return text(401, SESSION_EXPIRED);
  const method = init.method ?? "GET";
  const res = await fetch(`${process.env.API_BASE_URL}${path}`, {
    method,
    headers:
      init.body === undefined
        ? { authorization: `Bearer ${token}` }
        : { authorization: `Bearer ${token}`, "content-type": "application/json" },
    ...(init.body !== undefined && { body: init.body }),
    cache: "no-store",
  });
  if (!res.ok) {
    return text(res.status, res.status === 401 ? SESSION_EXPIRED : await errorMessage(res));
  }
  const headers = new Headers({
    "content-type": res.headers.get("content-type") ?? "application/pdf",
    "cache-control": "private, no-store",
  });
  const disposition = res.headers.get("content-disposition");
  if (disposition) headers.set("content-disposition", disposition);
  return new Response(res.body, { status: 200, headers });
}
