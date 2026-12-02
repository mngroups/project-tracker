import { describe, expect, it } from "vitest";

import { projectTypeLabel } from "../labels";
import { clientLoginMessage, publicFormUrl, whatsappLink, whatsappNumber } from "../share";

describe("share helpers", () => {
  it.each([
    ["0812 3456 7890", "6281234567890"],
    ["+62 812-3456-7890", "6281234567890"],
    ["6281234567890", "6281234567890"],
    ["123", null],
    ["", null],
    [null, null],
  ])("whatsappNumber(%j) -> %j", (phone, expected) => {
    expect(whatsappNumber(phone)).toBe(expected);
  });

  it("builds wa.me links with and without a number", () => {
    expect(whatsappLink("0812345678", "Halo & selamat")).toBe(
      "https://wa.me/62812345678?text=Halo%20%26%20selamat"
    );
    expect(whatsappLink(null, "hi")).toBe("https://wa.me/?text=hi");
  });

  it("builds the public URL and the login message", () => {
    expect(publicFormUrl("https://app.test", "tok")).toBe("https://app.test/ajukan/tok");
    const msg = clientLoginMessage({
      name: "Ani",
      origin: "https://app.test",
      email: "a@a.id",
      password: "pw",
    });
    expect(msg).toContain("Halo Ani");
    expect(msg).toContain("Login: https://app.test/login");
    expect(msg).toContain("Password sementara: pw");
    expect(msg).toContain("diminta mengganti password saat login pertama");
    expect(clientLoginMessage({ origin: "o", email: "e", password: "p" })).toMatch(/^Halo,/);
  });

  it("labels project types", () => {
    expect(projectTypeLabel("lainnya", undefined)).toBe("Lainnya");
    expect(projectTypeLabel("website", [{ id: "website", name: "Website" }])).toBe("Website");
    expect(projectTypeLabel("x", [])).toBe("x");
    expect(projectTypeLabel("", undefined)).toBe("-");
  });
});
