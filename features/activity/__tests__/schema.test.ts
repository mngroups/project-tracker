import { describe, expect, it } from "vitest";

import { noteFormSchema } from "../schema";

describe("noteFormSchema", () => {
  it("trims and requires a body", () => {
    expect(noteFormSchema.safeParse({ body: "  " }).error?.issues[0].message).toBe(
      "Catatan wajib diisi"
    );
    expect(noteFormSchema.parse({ body: " hi " }).body).toBe("hi");
  });
  it("caps at 1000 chars", () => {
    expect(noteFormSchema.safeParse({ body: "x".repeat(1001) }).error?.issues[0].message).toBe(
      "Maksimal 1000 karakter"
    );
  });
});
