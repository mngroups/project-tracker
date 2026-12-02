import { describe, expect, it } from "vitest";

import { EXTERNAL_LINK, safeHttpUrl } from "../safe-url";

describe("safeHttpUrl", () => {
  it("keeps http(s) and drops everything else", () => {
    expect(safeHttpUrl("https://a.id/x")).toBe("https://a.id/x");
    expect(safeHttpUrl("http://a.id")).toBe("http://a.id");
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("not a url")).toBeNull();
    expect(safeHttpUrl("")).toBeNull();
    expect(safeHttpUrl(null)).toBeNull();
    expect(EXTERNAL_LINK.rel).toBe("noreferrer noopener");
  });
});
