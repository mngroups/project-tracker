import { emailPreferenceResponseSchema } from "@/features/email/schema";
import { apiClient } from "@/lib/session";

/**
 * RFC 8058 one-click target of the weekly summary's `List-Unsubscribe` header. Mail providers POST
 * here from their own servers (cross-origin, no cookies), so there is no same-origin guard: the
 * signed `t` token is the credential, and the API checks it.
 */
export async function POST(request: Request): Promise<Response> {
  const token = new URL(request.url).searchParams.get("t");
  if (!token) return new Response(null, { status: 422 });
  try {
    await apiClient(
      "/v1/email/unsubscribe",
      { method: "POST", params: { t: token }, skipAuthRefresh: true },
      emailPreferenceResponseSchema
    );
    return new Response(null, { status: 200 });
  } catch (err) {
    // An ApiError carries the API's status (422 for a bad link); anything else is a gateway failure.
    const status = (err as { status?: unknown }).status;
    return new Response(null, { status: typeof status === "number" ? status : 502 });
  }
}

/** A person who opens the header link in a browser lands on the preference page instead. */
export function GET(request: Request): Response {
  const url = new URL(request.url);
  const page = new URL("/email/berhenti", url);
  page.search = url.search;
  return Response.redirect(page, 303);
}
