import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/session", () => ({ apiClient }));

const { addMemberAction, listMembersAction, removeMemberAction } = await import(
  "../members.actions"
);

const ok = (data: unknown) => ({ success: true, message: "ok", code: 200, data });
const fail = { success: false, message: "Gagal", code: 502, data: null };

describe("members actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists members", async () => {
    apiClient.mockResolvedValue(
      ok([{ user_id: "u1", name: "Budi", email: "b@b.id", added_at: "2026-11-01T00:00:00Z" }])
    );
    expect(await listMembersAction("p1")).toHaveLength(1);
    expect(apiClient.mock.calls[0][0]).toBe("/v1/projects/p1/members");
  });

  it("adds a member and returns the one-time password", async () => {
    apiClient.mockResolvedValue(
      ok({ user_id: "u1", email: "b@b.id", name: "Budi", created: true, temporary_password: "pw" })
    );
    const res = await addMemberAction("p1", { name: "Budi", email: "b@b.id" });
    expect(res).toMatchObject({ ok: true, data: { temporary_password: "pw" } });
    expect(apiClient.mock.calls[0][1]).toMatchObject({ method: "POST" });
  });

  it("removes a member", async () => {
    apiClient.mockResolvedValue(ok(null));
    await removeMemberAction("p1", "u/1");
    expect(apiClient.mock.calls[0][0]).toBe("/v1/projects/p1/members/u%2F1");
    expect(apiClient.mock.calls[0][1]).toMatchObject({ method: "DELETE" });
  });

  it("throws failed envelopes", async () => {
    apiClient.mockResolvedValue(fail);
    await expect(listMembersAction("p")).rejects.toThrow("Gagal");
    // Writes return a result: production masks the message of a thrown Server Action error.
    expect(await addMemberAction("p", { name: "a", email: "a@a.id" })).toMatchObject({
      ok: false,
      error: { message: "Gagal" },
    });
    expect(await removeMemberAction("p", "u")).toMatchObject({ ok: false });
  });
});
