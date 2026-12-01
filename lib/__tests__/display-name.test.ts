import { beforeEach, describe, expect, it, vi } from "vitest";

const get = vi.fn();
vi.mock("next/headers", () => ({ cookies: async () => ({ get }) }));

const { getDisplayName } = await import("../display-name");

const jwt = (payload: unknown) =>
  `h.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.s`;
const cookiesOf = (map: Record<string, string>) =>
  get.mockImplementation((key: string) => (map[key] ? { value: map[key] } : undefined));

describe("getDisplayName", () => {
  beforeEach(() => vi.clearAllMocks());

  it("prefers the username cookie", async () => {
    cookiesOf({ pt_username: "Budi", pt_access_token: jwt({ name: "Ani" }) });
    expect(await getDisplayName()).toBe("Budi");
  });

  it("falls back to the token name, then preferred_username", async () => {
    cookiesOf({ pt_access_token: jwt({ name: "Ani", preferred_username: "ani" }) });
    expect(await getDisplayName()).toBe("Ani");
    cookiesOf({ pt_access_token: jwt({ preferred_username: "ani" }) });
    expect(await getDisplayName()).toBe("ani");
  });

  it("returns null for a missing, malformed or nameless token", async () => {
    cookiesOf({});
    expect(await getDisplayName()).toBeNull();
    cookiesOf({ pt_access_token: "garbage" });
    expect(await getDisplayName()).toBeNull();
    cookiesOf({ pt_access_token: "a.!!!.c" });
    expect(await getDisplayName()).toBeNull();
    cookiesOf({ pt_access_token: jwt({ sub: "1" }) });
    expect(await getDisplayName()).toBeNull();
    cookiesOf({ pt_access_token: jwt({ name: 5 }) });
    expect(await getDisplayName()).toBeNull();
  });
});
