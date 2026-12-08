import { assertSameOriginRequest, guardedJsonError } from "@mono/auth/server";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { proxyPdf } from "@/lib/pdf-proxy";

/** Sample invoice on the current letterhead and layout. POST because it carries the draft layout. */
export async function POST(request: NextRequest) {
  try {
    assertSameOriginRequest(request);
  } catch (error) {
    return guardedJsonError(error) ?? NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  return proxyPdf("/v1/letterheads/preview", { method: "POST", body: await request.text() });
}
