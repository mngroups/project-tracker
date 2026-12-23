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
  getSlotsAction,
  presignIntakeFileAction,
  saveIntakeDraftAction,
  submitIntakeAction,
} = await import("../intake.actions");

const ok = (data: unknown) => ({ success: true, message: "ok", code: 200, data });
const view = {
  kind: "public",
  label: "Acme",
  form: { id: "f", title: "T", estimated_minutes: 1, steps: [] },
  form_version: "discovery-v1",
  answers: {},
  status: null,
  files: [],
};

describe("intake actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    headerValues.clear();
  });

  it("reads the link anonymously and forwards the visitor's IP", async () => {
    headerValues.set("x-forwarded-for", "203.0.113.9, 10.0.0.1");
    apiClient.mockResolvedValue(ok(view));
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
    apiClient.mockResolvedValue(ok({ ...view, label: "" }));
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

  it("reads the free slots anonymously", async () => {
    const slots = { available: true, slot_minutes: 60, slots: ["2026-12-29T13:00:00+07:00"] };
    apiClient.mockResolvedValue(ok(slots));
    expect(await getSlotsAction("to/ken")).toEqual({ ok: true, data: slots });
    const [path, options] = apiClient.mock.calls[0];
    expect(path).toBe("/v1/intake/to%2Fken/slots");
    expect(options).toMatchObject({ method: "GET", skipAuthRefresh: true });
  });

  it("saves a draft as answers (merge happens on the API)", async () => {
    apiClient.mockResolvedValue(ok({ ...view, kind: "invite", status: "draft" }));
    await saveIntakeDraftAction("t", { business_name: "PT A", services: ["website"] });
    const [path, options] = apiClient.mock.calls[0];
    expect(path).toBe("/v1/intake/t");
    expect(options.method).toBe("PUT");
    expect(JSON.parse(options.body)).toEqual({
      answers: { business_name: "PT A", services: ["website"] },
    });
  });

  it("submits the answers with the honeypot", async () => {
    apiClient.mockResolvedValue(ok({ id: "i1", status: "submitted" }));
    expect(await submitIntakeAction("t", { business_name: "PT A" }, "")).toEqual({
      ok: true,
      data: { id: "i1", status: "submitted" },
    });
    const [path, options] = apiClient.mock.calls[0];
    expect(path).toBe("/v1/intake/t/submit");
    expect(options.skipAuthRefresh).toBe(true);
    expect(JSON.parse(options.body)).toEqual({ answers: { business_name: "PT A" }, website: "" });
  });

  it("waits up to 45 s for a submit only and sends the form version it was loaded with", async () => {
    apiClient.mockResolvedValue(ok({ id: "i1", status: "submitted" }));
    await submitIntakeAction("t", { a: 1 }, "", "discovery-v1");
    const [, options] = apiClient.mock.calls[0];
    expect(options.timeoutMs).toBe(45_000);
    expect(JSON.parse(options.body)).toEqual({
      answers: { a: 1 },
      website: "",
      form_version: "discovery-v1",
    });
    await getSlotsAction("t");
    expect(apiClient.mock.calls[1][1].timeoutMs).toBeUndefined();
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
