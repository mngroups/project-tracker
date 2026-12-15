import { ApiError } from "@mono/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));

const {
  approveIntakeAction,
  createIntakeLinkAction,
  getIntakeDetailAction,
  getIntakeFileUrlAction,
  listIntakeLinksAction,
  listIntakesAction,
  rejectIntakeAction,
} = await import("../intakes.actions");

const ok = (data: unknown) => ({ success: true, message: "ok", code: 200, data });
const fail = { success: false, message: "Gagal", code: 409, data: null };
const summary = {
  id: "i1",
  status: "submitted",
  company_name: "PT A",
  contact_name: "Ani",
  contact_email: "a@a.id",
  project_title: "App",
  project_type: "website",
  link_kind: "public",
  link_label: "Publik",
  files_count: 0,
  submitted_at: "2026-11-01T00:00:00Z",
  created_at: "2026-11-01T00:00:00Z",
  project_id: null,
};
const detail = {
  ...summary,
  contact_phone: "0812",
  contact_title: "",
  goals: "g",
  scope: "s",
  target_users: "",
  references: "",
  target_date: null,
  budget_range: null,
  reject_reason: null,
  decided_by_name: null,
  decided_at: null,
  link_id: "l1",
  files: [],
};

describe("intakes actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists by status", async () => {
    apiClient.mockResolvedValue(
      ok({ items: [summary], counts: { draft: 0, submitted: 1, approved: 0, rejected: 0 } })
    );
    const res = await listIntakesAction("submitted");
    expect(res.counts.submitted).toBe(1);
    expect(apiClient.mock.calls[0][1]).toMatchObject({ params: { status: "submitted" } });
    await listIntakesAction();
    expect(apiClient.mock.calls[1][1].params).toBeUndefined();
  });

  it("reads a detail and a file URL", async () => {
    apiClient.mockResolvedValueOnce(ok(detail));
    expect((await getIntakeDetailAction("i1")).company_name).toBe("PT A");
    apiClient.mockResolvedValueOnce(ok({ url: "https://s3/x", expires_in: 300 }));
    expect(await getIntakeFileUrlAction("i1", "f1")).toBe("https://s3/x");
    expect(apiClient.mock.calls[1][0]).toBe("/v1/intakes/i1/files/f1/download");
  });

  it("lists links", async () => {
    apiClient.mockResolvedValue(
      ok({
        public: { id: null, active: false, created_at: null },
        website: { id: "w1", active: true, created_at: "2026-10-01T03:00:00Z" },
        invites: [],
      })
    );
    const links = await listIntakeLinksAction();
    expect(links.public.active).toBe(false);
    expect(links.website.active).toBe(true);
  });

  it("creates a public link and an invite without empty optional fields", async () => {
    apiClient.mockResolvedValue(ok({ id: "l", kind: "public", token: "tok", intake_id: null }));
    expect(await createIntakeLinkAction({ kind: "public" })).toMatchObject({
      ok: true,
      data: { token: "tok" },
    });
    expect(JSON.parse(apiClient.mock.calls[0][1].body)).toEqual({ kind: "public" });
    await createIntakeLinkAction({
      kind: "invite",
      label: "Rudi",
      company_name: "",
      contact_name: "Rudi",
      contact_email: "",
    });
    expect(JSON.parse(apiClient.mock.calls[1][1].body)).toEqual({
      kind: "invite",
      label: "Rudi",
      contact_name: "Rudi",
    });
  });

  it("rejects and approves", async () => {
    apiClient.mockResolvedValueOnce(ok(null));
    await rejectIntakeAction("i1", "Tidak cocok");
    expect(JSON.parse(apiClient.mock.calls[0][1].body)).toEqual({ reason: "Tidak cocok" });
    apiClient.mockResolvedValueOnce(
      ok({
        project_id: "p1",
        client: { user_id: "u", email: "a@a.id", created: true, temporary_password: "pw" },
        client_access: "granted",
      })
    );
    const res = await approveIntakeAction("i1", {
      name: "App",
      create_client_account: true,
    });
    expect(res).toMatchObject({ ok: true, data: { client: { temporary_password: "pw" } } });
  });

  it("throws the envelope failure from the read actions", async () => {
    apiClient.mockResolvedValue(fail);
    await expect(listIntakesAction()).rejects.toThrow();
    await expect(getIntakeDetailAction("i")).rejects.toThrow();
    await expect(getIntakeFileUrlAction("i", "f")).rejects.toThrow();
    await expect(listIntakeLinksAction()).rejects.toThrow();
  });

  it("returns failures of the write actions as results, so the message survives production", async () => {
    apiClient.mockRejectedValue(new ApiError("Kode project sudah dipakai", 409));
    expect(
      await approveIntakeAction("i1", { name: "n", create_client_account: false })
    ).toMatchObject({ ok: false, error: { status: 409, message: "Kode project sudah dipakai" } });
    expect(await rejectIntakeAction("i1", "x")).toMatchObject({
      ok: false,
      error: { status: 409 },
    });
    expect(await createIntakeLinkAction({ kind: "public" })).toMatchObject({ ok: false });
    apiClient.mockResolvedValue(fail);
    expect(await rejectIntakeAction("i1", "x")).toMatchObject({
      ok: false,
      error: { message: "Gagal" },
    });
  });
});
