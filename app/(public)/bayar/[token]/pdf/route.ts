/**
 * The pay link's invoice PDF. Anonymous (the token in the path is the credential), so it does not
 * go through `proxyPdf`, which needs a session. The visitor's IP is forwarded for the rate limit.
 */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip");
  const res = await fetch(`${process.env.API_BASE_URL}/v1/pay/${encodeURIComponent(token)}/pdf`, {
    headers: ip ? { "X-Forwarded-For": ip } : undefined,
    cache: "no-store",
  });
  const headers = new Headers({ "cache-control": "private, no-store" });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: unknown } | null;
    headers.set("content-type", "text/plain; charset=utf-8");
    const message = typeof body?.message === "string" ? body.message : "Gagal memuat PDF";
    return new Response(message, { status: res.status, headers });
  }
  headers.set("content-type", res.headers.get("content-type") ?? "application/pdf");
  const disposition = res.headers.get("content-disposition");
  if (disposition) headers.set("content-disposition", disposition);
  return new Response(res.body, { status: 200, headers });
}
