import { ApiError } from "@mono/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));

const {
  addLeadNoteAction,
  createLeadAction,
  getLeadAction,
  inviteLeadAction,
  listLeadsAction,
  takeOverLeadAction,
  updateLeadAction,
} = await import("../leads.actions");

const ok = (data: unknown) => ({ success: true, message: "ok", code: 200, data });
const fail = { success: false, message: "Gagal", code: 409, data: null };
const lead = {
  id: "l1",
  name: "Budi",
  business_name: "",
  whatsapp: "",
  email: "",
  source: "whatsapp",
  platform: null,
  stage: "new",
  owner_name: "Sari",
  next_follow_up_on: null,
  due: false,
  updated_at: "2026-12-01T00:00:00Z",
};

describe("leads actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists with only the filters that are set", async () => {
    apiClient.mockResolvedValue(ok({ items: [lead] }));
    expect(await listLeadsAction({ due: "1", q: "" })).toEqual([lead]);
    expect(apiClient).toHaveBeenCalledWith(
      "/v1/leads",
      { method: "GET", params: { due: "1" } },
      expect.anything()
    );
  });

  it("lists without params when there are no filters", async () => {
    apiClient.mockResolvedValue(ok({ items: [] }));
    await listLeadsAction();
    expect(apiClient.mock.calls[0][1]).toEqual({ method: "GET", params: undefined });
  });

  it("throws when the list fails", async () => {
    apiClient.mockResolvedValue(fail);
    await expect(listLeadsAction()).rejects.toBeInstanceOf(ApiError);
  });

  it("posts the body to create", async () => {
    apiClient.mockResolvedValue(ok(lead));
    const res = await createLeadAction({ name: "Budi", source: "whatsapp" });
    expect(apiClient).toHaveBeenCalledWith(
      "/v1/leads",
      { method: "POST", body: JSON.stringify({ name: "Budi", source: "whatsapp" }) },
      expect.anything()
    );
    expect(res).toMatchObject({ ok: true });
  });

  it("returns a failure result when create fails", async () => {
    apiClient.mockResolvedValue(fail);
    const res = await createLeadAction({ name: "Budi", source: "whatsapp" });
    expect(res).toMatchObject({ ok: false });
  });

  describe("detail actions", () => {
    const detail = {
      ...lead,
      services: [],
      lost_reason: null,
      owner_id: "u1",
      project_id: null,
      project_code: null,
      created_at: "x",
      activities: [],
      intakes: [],
    };

    it("gets a lead", async () => {
      apiClient.mockResolvedValue(ok(detail));
      expect(await getLeadAction("l1")).toMatchObject({ id: "l1" });
      expect(apiClient.mock.calls[0][0]).toBe("/v1/leads/l1");
    });

    it("throws when get fails", async () => {
      apiClient.mockResolvedValue(fail);
      await expect(getLeadAction("l1")).rejects.toBeInstanceOf(ApiError);
    });

    it("patches, takes over, adds a note and invites", async () => {
      apiClient.mockResolvedValue(ok(detail));
      await updateLeadAction("l1", { stage: "proposal" });
      expect(apiClient.mock.calls[0].slice(0, 2)).toEqual([
        "/v1/leads/l1",
        { method: "PATCH", body: JSON.stringify({ stage: "proposal" }) },
      ]);
      await takeOverLeadAction("l1");
      expect(apiClient.mock.calls[1].slice(0, 2)).toEqual([
        "/v1/leads/l1/take-over",
        { method: "POST" },
      ]);
      await addLeadNoteAction("l1", { body: "x", next_follow_up_on: null });
      expect(apiClient.mock.calls[2][0]).toBe("/v1/leads/l1/notes");
      apiClient.mockResolvedValue(ok({ url: "u", token: "t" }));
      const res = await inviteLeadAction("l1");
      expect(apiClient.mock.calls[3][0]).toBe("/v1/leads/l1/invite");
      expect(res).toMatchObject({ ok: true, data: { url: "u" } });
    });
  });
});
