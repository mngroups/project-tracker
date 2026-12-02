import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));
const headerValues = new Map<string, string>();
vi.mock("next/headers", () => ({
  headers: vi.fn(async () => ({ get: (k: string) => headerValues.get(k) ?? null })),
}));

const { ApiError } = await import("@mono/auth");
const {
  commitIntakeFileAction,
  getIntakeAction,
  presignIntakeFileAction,
  saveIntakeDraftAction,
  submitIntakeAction,
} = await import("../intake.actions");

const ok = (data: unknown) => ({ success: true, message: "ok", code: 200, data });
const fields = {
  company_name: "PT A",
  contact_name: "Ani",
  contact_email: "a@a.id",
  contact_phone: "0812345678",
  contact_title: "",
  project_title: "App",
  project_type: "website",
  goals: "g",
  scope: "s",
  target_users: "",
  references: "",
  target_date: "",
  budget_range: "" as const,
  website: "",
};

describe("intake actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headerValues.clear();
  });

  it("reads the link anonymously and forwards the visitor's IP", async () => {
    headerValues.set("x-forwarded-for", "203.0.113.9, 10.0.0.1");
    apiClient.mockResolvedValue(
      ok({ kind: "public", label: "Acme", templates: [], intake: null, status: null, files: [] })
    );
    const res = await getIntakeAction("to/ken");
    expect(res).toMatchObject({ ok: true, data: { label: "Acme" } });
    const [path, options] = apiClient.mock.calls[0];
    expect(path).toBe("/v1/intake/to%2Fken");
    expect(options).toMatchObject({
      method: "GET",
      skipAuthRefresh: true,
      headers: { "X-Forwarded-For": "203.0.113.9" },
    });
  });

  it("falls back to x-real-ip and omits the header without an address", async () => {
    apiClient.mockResolvedValue(
      ok({ kind: "public", label: "", templates: [], intake: null, status: null, files: [] })
    );
    headerValues.set("x-real-ip", "198.51.100.2");
    await getIntakeAction("t");
    expect(apiClient.mock.calls[0][1].headers).toEqual({ "X-Forwarded-For": "198.51.100.2" });
    headerValues.clear();
    await getIntakeAction("t");
    expect(apiClient.mock.calls[1][1].headers).toBeUndefined();
  });

  it("returns the HTTP status of a dead link instead of throwing", async () => {
    apiClient.mockRejectedValue(new ApiError("Link sudah tidak berlaku", 410));
    expect(await getIntakeAction("t")).toMatchObject({ ok: false, error: { status: 410 } });
  });

  it("saves a draft with empty date and budget as null", async () => {
    apiClient.mockResolvedValue(
      ok({ kind: "invite", label: "A", templates: [], intake: null, status: "draft", files: [] })
    );
    await saveIntakeDraftAction("t", fields);
    const [path, options] = apiClient.mock.calls[0];
    expect(path).toBe("/v1/intake/t");
    expect(options.method).toBe("PUT");
    expect(JSON.parse(options.body)).toMatchObject({ target_date: null, budget_range: null });
  });

  it("submits, leaving out an empty date and budget but keeping the honeypot", async () => {
    apiClient.mockResolvedValue(ok({ id: "i1", status: "submitted" }));
    expect(await submitIntakeAction("t", fields)).toEqual({
      ok: true,
      data: { id: "i1", status: "submitted" },
    });
    const body = JSON.parse(apiClient.mock.calls[0][1].body);
    expect(body).not.toHaveProperty("target_date");
    expect(body).not.toHaveProperty("budget_range");
    expect(body.website).toBe("");

    await submitIntakeAction("t", {
      ...fields,
      target_date: "2026-12-01",
      budget_range: "lt_50jt",
    });
    expect(JSON.parse(apiClient.mock.calls[1][1].body)).toMatchObject({
      target_date: "2026-12-01",
      budget_range: "lt_50jt",
    });
  });

  it("presigns and commits an upload", async () => {
    apiClient.mockResolvedValueOnce(
      ok({
        upload_uuid: "u1",
        s3_key: "intake/x/u1/a.pdf",
        presign_url: "https://s3/put",
        fields: {},
      })
    );
    const presigned = await presignIntakeFileAction("t", {
      filename: "a.pdf",
      content_type: "application/pdf",
      size: 10,
    });
    expect(presigned).toMatchObject({
      ok: true,
      data: { uploadId: "u1", s3_key: "intake/x/u1/a.pdf" },
    });
    expect(apiClient.mock.calls[0][0]).toBe("/v1/intake/t/files/presign");

    apiClient.mockResolvedValueOnce(
      ok({ id: "f1", file_name: "a.pdf", content_type: "application/pdf", size: 10 })
    );
    expect(
      await commitIntakeFileAction("t", { upload_uuid: "u1", s3_key: "k", file_name: "a.pdf" })
    ).toMatchObject({ ok: true, data: { id: "f1" } });
    expect(apiClient.mock.calls[1][0]).toBe("/v1/intake/t/files");
  });
});
