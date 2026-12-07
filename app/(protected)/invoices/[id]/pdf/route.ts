import { proxyPdf } from "@/lib/pdf-proxy";

/** Invoice PDF, streamed from the API with the session token. The API enforces who may see it. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyPdf(`/v1/invoices/${encodeURIComponent(id)}/pdf`);
}
