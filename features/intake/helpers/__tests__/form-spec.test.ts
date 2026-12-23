import { describe, expect, it } from "vitest";

import { FORM, SLOT_FORM, VALID_ANSWERS } from "@/test-utils/intake-form";

import {
  answerParts,
  cleanAnswers,
  firstInvalidStep,
  isHttpUrl,
  isVisible,
  questionError,
  remainingMinutes,
  serverFieldErrors,
  stepErrors,
  visibleQuestions,
} from "../form-spec";

const q = (id: string) => {
  const found = FORM.steps.flatMap((s) => s.questions).find((x) => x.id === id);
  if (!found) throw new Error(id);
  return found;
};
const all = FORM.steps.flatMap((s) => s.questions);

describe("isVisible / visibleQuestions", () => {
  it("shows a conditional question only when a listed value is chosen", () => {
    expect(isVisible(q("interior_city"), { services: ["website"] })).toBe(false);
    expect(isVisible(q("interior_city"), { services: ["website", "interior"] })).toBe(true);
    expect(isVisible(q("web_platform"), { services: ["mobile_app"] })).toBe(true);
    expect(isVisible(q("business_name"), {})).toBe(true);
  });
  it("accepts a string answer for the controlling question", () => {
    expect(
      isVisible(
        { ...q("web_platform"), show_if: { question: "budget", values: ["x"] } },
        { budget: "x" }
      )
    ).toBe(true);
  });
  it("filters a step", () => {
    const ids = (a: Record<string, unknown>) => visibleQuestions(FORM.steps[2], a).map((x) => x.id);
    expect(ids({})).toEqual(["services", "service_priority"]);
    expect(ids({ services: ["interior"] })).toContain("interior_city");
  });
});

describe("questionError", () => {
  it("requires text, email and phone formats", () => {
    expect(questionError(q("business_name"), {})).toBe("Wajib diisi");
    expect(questionError(q("job_title"), {})).toBe("");
    expect(questionError(q("email"), { email: "x" })).toBe("Email tidak valid");
    expect(questionError(q("email"), { email: "a@b.co" })).toBe("");
    expect(questionError(q("whatsapp"), { whatsapp: "12" })).toBe("Nomor tidak valid");
  });
  it("requires a pick and the Lainnya text", () => {
    expect(questionError(q("meeting_days"), {})).toBe("Wajib diisi");
    expect(questionError(q("how_found"), {})).toBe("");
    expect(questionError(q("main_goals"), { main_goals: ["lainnya"] })).toBe(
      "Tulis pilihan Lainnya"
    );
    expect(questionError(q("main_goals"), { main_goals: ["lainnya"], main_goals_other: "x" })).toBe(
      ""
    );
  });
  it("validates the launch date, asset links and priorities", () => {
    expect(questionError(q("target_launch"), {})).toBe("Pilih tanggal atau Fleksibel");
    expect(
      questionError(q("target_launch"), { target_launch: { flexible: false, date: "2027-01-01" } })
    ).toBe("");
    expect(
      questionError(q("assets"), { assets: { logo: { link: "javascript:alert(1)" } } })
    ).toMatch(/http/);
    expect(questionError(q("assets"), { assets: { logo: { link: "" } } })).toBe("");
    expect(questionError(q("service_priority"), { services: ["website"] })).toMatch(
      /Wajib atau Pelengkap/
    );
    expect(
      questionError(q("service_priority"), {
        services: ["website"],
        service_priority: { website: "wajib" },
      })
    ).toBe("");
  });
});

describe("stepErrors", () => {
  it("ignores hidden required questions", () => {
    expect(
      Object.keys(
        stepErrors(FORM.steps[2], {
          services: ["interior"],
          service_priority: { interior: "wajib" },
        })
      )
    ).toEqual([]);
    expect(
      Object.keys(
        stepErrors(FORM.steps[2], { services: ["website"], service_priority: { website: "wajib" } })
      )
    ).toEqual(["web_platform"]);
  });
});

describe("answerParts", () => {
  it("renders chips, other text, priorities, assets and dates", () => {
    expect(
      answerParts(q("main_goals"), {
        main_goals: ["penjualan", "lainnya"],
        main_goals_other: "Ekspor",
      }).chips
    ).toEqual(["Meningkatkan penjualan", "Lainnya: Ekspor"]);
    expect(answerParts(q("main_goals"), { main_goals: ["lainnya"] }).chips).toEqual(["Lainnya"]);
    expect(
      answerParts(
        q("service_priority"),
        { service_priority: { website: "wajib", mobile_app: "pelengkap", x: "?" } },
        all
      ).chips
    ).toEqual(["Website/Platform digital: Wajib", "Mobile app: Pelengkap", "x: ?"]);
    expect(
      answerParts(q("service_priority"), { service_priority: { website: "wajib" } }).chips
    ).toEqual(["website: Wajib"]);
    expect(
      answerParts(q("assets"), { assets: { logo: { link: "https://d.test/x" }, guideline: {} } })
        .assets
    ).toEqual([
      { label: "Logo", link: "https://d.test/x" },
      { label: "Brand guideline", link: "" },
    ]);
    expect(answerParts(q("target_launch"), { target_launch: { flexible: true } }).text).toBe(
      "Fleksibel"
    );
    expect(
      answerParts(q("target_launch"), { target_launch: { flexible: false, date: "2027-01-01" } })
        .text
    ).toBe("2027-01-01");
    expect(answerParts(q("business_name"), { business_name: "A" }).text).toBe("A");
    expect(answerParts(q("business_name"), {}).text).toBe("");
  });
});

describe("misc", () => {
  it("accepts only http(s) urls", () => {
    expect(isHttpUrl("https://a.test")).toBe(true);
    expect(isHttpUrl("http://a.test")).toBe(true);
    expect(isHttpUrl("ftp://a.test")).toBe(false);
    expect(isHttpUrl("nope")).toBe(false);
  });
  it("estimates the remaining minutes", () => {
    expect(remainingMinutes(FORM, 0)).toBe(12);
    expect(remainingMinutes(FORM, 4)).toBe(3);
  });
});

describe("cleanAnswers", () => {
  it("drops hidden answers, stale priorities and unused other text", () => {
    const out = cleanAnswers(FORM, {
      ...VALID_ANSWERS,
      services: ["website"],
      service_priority: { website: "wajib", interior: "wajib" },
      interior_city: "Bandung",
      main_goals_other: "stale",
      how_found: "lainnya",
      how_found_other: " Teman ",
      target_launch: { flexible: true, date: "2027-01-01" },
    });
    expect(out.interior_city).toBeUndefined();
    expect(out.service_priority).toEqual({ website: "wajib" });
    expect(out.main_goals_other).toBeUndefined();
    expect(out.how_found_other).toBe("Teman");
    expect(out.target_launch).toEqual({ flexible: true });
    expect(
      cleanAnswers(FORM, { target_launch: { flexible: false, date: "2027-01-01" } }).target_launch
    ).toEqual({ flexible: false, date: "2027-01-01" });
  });
});

describe("serverFieldErrors / firstInvalidStep", () => {
  const ids = all.map((x) => x.id);
  const err = (issues: unknown) => ({ data: { issues } });
  it("maps issue paths to question ids", () => {
    expect(
      serverFieldErrors(
        err([
          { path: ["answers", "email"], message: "Email tidak valid" },
          { path: ["answers", "main_goals_other"], message: "Wajib" },
          { path: ["answers", "assets", "logo", "link"], message: "Bukan URL" },
          { path: ["answers", "email"], message: "duplikat" },
          { path: ["answers", "nope"], message: "x" },
          { path: ["body"], message: "x" },
          { path: ["answers", "email"], message: 3 },
          {},
        ]),
        ids
      )
    ).toEqual([
      { id: "email", message: "Email tidak valid" },
      { id: "main_goals", message: "Wajib" },
      { id: "assets", message: "Bukan URL", assetKey: "logo" },
    ]);
  });
  it("maps a nested asset link", () => {
    expect(
      serverFieldErrors(
        err([{ path: ["answers", "assets", "logo", "link"], message: "Bukan URL" }]),
        ["assets"]
      )
    ).toEqual([{ id: "assets", message: "Bukan URL", assetKey: "logo" }]);
  });
  it("returns nothing without issues", () => {
    expect(serverFieldErrors(new Error("x"), ids)).toEqual([]);
    expect(serverFieldErrors(null, ids)).toEqual([]);
    expect(serverFieldErrors({ data: { issues: "x" } }, ids)).toEqual([]);
  });
  it("finds the first step with a client error", () => {
    expect(firstInvalidStep(FORM, VALID_ANSWERS)).toBe(-1);
    expect(firstInvalidStep(FORM, { ...VALID_ANSWERS, about_business: "" })).toBe(1);
  });
});

describe("slot booking", () => {
  const slotQ = (id: string) => {
    const found = SLOT_FORM.steps.flatMap((s) => s.questions).find((x) => x.id === id);
    if (!found) throw new Error(id);
    return found;
  };
  const ISO = "2026-12-29T13:00:00+07:00";

  it("shows the slot and hides the preferences only when slots are on", () => {
    const ids = (on: boolean) => visibleQuestions(SLOT_FORM.steps[0], {}, on).map((x) => x.id);
    expect(ids(true)).toContain("meeting_slot");
    expect(ids(true)).not.toContain("meeting_days");
    expect(ids(false)).not.toContain("meeting_slot");
    expect(ids(false)).toContain("meeting_days");
  });
  it("requires a slot, and preferences only while no slot is picked", () => {
    expect(questionError(slotQ("meeting_slot"), {})).toBe("Pilih jadwal");
    expect(questionError(slotQ("meeting_slot"), { meeting_slot: ISO })).toBe("");
    expect(questionError(slotQ("meeting_days"), {})).toBe("Wajib diisi");
    expect(questionError(slotQ("meeting_days"), { meeting_slot: ISO }, true)).toBe("");
    // With the picker off, a stale slot answer never waives the preferences.
    expect(questionError(slotQ("meeting_days"), { meeting_slot: ISO })).toBe("Wajib diisi");
  });
  it("validates a step against the calendar mode", () => {
    const step = SLOT_FORM.steps[0];
    expect(stepErrors(step, {}, true)).toHaveProperty("meeting_slot");
    expect(stepErrors(step, {}, true)).not.toHaveProperty("meeting_days");
    expect(stepErrors(step, {})).toHaveProperty("meeting_days");
    expect(firstInvalidStep(SLOT_FORM, { ...VALID_ANSWERS, meeting_days: [] })).toBe(0);
    expect(firstInvalidStep(SLOT_FORM, { ...VALID_ANSWERS, meeting_slot: ISO }, true)).toBe(-1);
  });
  it("labels the answer and sends only what is visible", () => {
    expect(answerParts(slotQ("meeting_slot"), { meeting_slot: ISO }).text).toBe(
      "Selasa, 29 Desember 2026 13.00 WIB"
    );
    expect(answerParts(slotQ("meeting_slot"), {}).text).toBe("");
    const withSlot = cleanAnswers(SLOT_FORM, { ...VALID_ANSWERS, meeting_slot: ISO }, true);
    expect(withSlot.meeting_slot).toBe(ISO);
    expect(withSlot).not.toHaveProperty("meeting_days");
    const without = cleanAnswers(SLOT_FORM, { ...VALID_ANSWERS, meeting_slot: ISO });
    expect(without).not.toHaveProperty("meeting_slot");
    expect(without.meeting_days).toEqual(["senin"]);
  });
});
