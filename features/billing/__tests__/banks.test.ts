import { describe, expect, it } from "vitest";

import { BANKS, bankChoice, OTHER_BANK } from "../banks";

describe("bankChoice", () => {
  it("is empty for no bank, the name for a listed bank, else Bank lain", () => {
    expect(bankChoice("")).toBe("");
    expect(bankChoice("BCA")).toBe("BCA");
    expect(bankChoice("Bank Lama")).toBe(OTHER_BANK);
  });

  it("lists each bank once", () => {
    expect(new Set(BANKS).size).toBe(BANKS.length);
  });
});
