import { describe, expect, it } from "vitest";

import { APP_NAME, THEME_COLOR } from "@/lib/app-config";
import manifest from "../manifest";

describe("web app manifest", () => {
  it("is installable: standalone, scoped to the app, with any + maskable icons", () => {
    const m = manifest();
    expect(m).toMatchObject({
      name: APP_NAME,
      start_url: "/",
      scope: "/",
      display: "standalone",
      theme_color: THEME_COLOR,
    });
    const icons = m.icons ?? [];
    expect(icons.filter((i) => i.purpose === "any").map((i) => i.sizes)).toEqual([
      "192x192",
      "512x512",
    ]);
    expect(icons.some((i) => i.purpose === "maskable" && i.sizes === "512x512")).toBe(true);
  });
});
