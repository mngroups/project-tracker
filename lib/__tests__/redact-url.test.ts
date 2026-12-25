import { describe, expect, it } from "vitest";

import { redactUrl } from "../redact-url";

describe("redactUrl", () => {
  it.each([
    ["http://be/v1/intake/AbC-_123", "http://be/v1/intake/:token"],
    ["http://be/v1/intake/AbC-_123/files/presign", "http://be/v1/intake/:token/files/presign"],
    ["http://be/v1/intake/tok?x=1", "http://be/v1/intake/:token?x=1"],
    ["http://be/v1/pay/AbC-_123/checkout", "http://be/v1/pay/:token/checkout"],
  ])("%s", (url, expected) => expect(redactUrl(url)).toBe(expected));

  it("leaves other URLs alone, including the manage intake routes", () => {
    expect(redactUrl("http://be/v1/intakes/abc")).toBe("http://be/v1/intakes/abc");
    expect(redactUrl("http://be/v1/projects")).toBe("http://be/v1/projects");
  });
});
