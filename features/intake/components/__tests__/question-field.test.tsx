import { Form } from "@mono/ui";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type FieldValues, useForm } from "react-hook-form";
import { beforeAll, describe, expect, it } from "vitest";

import { FORM } from "@/test-utils/intake-form";

import type { Question } from "../../schema";
import { QuestionField } from "../question-field";

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const all = FORM.steps.flatMap((s) => s.questions);
const q = (id: string): Question => {
  const found = all.find((x) => x.id === id);
  if (!found) throw new Error(id);
  return found;
};

let latest: FieldValues = {};

function Harness({
  question,
  defaults = {},
  error,
}: {
  question: Question;
  defaults?: FieldValues;
  error?: string;
}) {
  const form = useForm<FieldValues>({ defaultValues: defaults });
  latest = form.watch();
  return (
    <Form {...form}>
      <QuestionField form={form} q={question} all={all} error={error} />
    </Form>
  );
}

const draw = (id: string, defaults?: FieldValues, error?: string) =>
  render(<Harness question={q(id)} defaults={defaults} error={error} />);

describe("QuestionField", () => {
  it.each([
    ["business_name", /^Nama bisnis\/brand \*/, "text"],
    ["email", /^Email \*/, "email"],
    ["whatsapp", /^WhatsApp \*/, "tel"],
    ["job_title", /^Jabatan \(opsional\)$/, "text"],
  ])("renders %s as a %s input and stores what is typed", async (id, name, type) => {
    draw(id);
    const input = screen.getByLabelText(name);
    expect(input).toHaveAttribute("type", type);
    await userEvent.type(input, "abc");
    expect(latest[id]).toBe("abc");
  });

  it("shows the help text under a field", () => {
    draw("whatsapp");
    expect(screen.getByText("contoh: 0812 3456 7890")).toBeInTheDocument();
  });

  it("renders a textarea with a counter", async () => {
    draw("about_business");
    await userEvent.type(screen.getByLabelText(/^Tentang bisnis/), "Halo");
    expect(latest.about_business).toBe("Halo");
    expect(screen.getByText(/4\s*\/\s*4000/)).toBeInTheDocument();
  });

  it("renders multi as checkbox chips with a Lainnya text input", async () => {
    draw("main_goals", undefined, "Wajib diisi");
    const group = screen.getByRole("group", { name: "Tujuan utama *" });
    expect(within(group).getAllByRole("checkbox")).toHaveLength(3);
    expect(screen.getByRole("alert")).toHaveTextContent("Wajib diisi");
    await userEvent.click(screen.getByRole("checkbox", { name: "Brand image" }));
    expect(latest.main_goals).toEqual(["brand"]);
    expect(screen.queryByLabelText(/^Tulis pilihan Lainnya/)).toBeNull();
    await userEvent.click(screen.getByRole("checkbox", { name: "Lainnya" }));
    await userEvent.type(screen.getByLabelText(/^Tulis pilihan Lainnya/), "Ekspor");
    expect(latest.main_goals_other).toBe("Ekspor");
    await userEvent.click(screen.getByRole("checkbox", { name: "Brand image" }));
    expect(latest.main_goals).toEqual(["lainnya"]);
  });

  it("keeps every chip at least 44px tall", () => {
    draw("main_goals");
    for (const box of screen.getAllByRole("checkbox")) {
      expect(box.closest("label")?.className).toContain("min-h-11");
    }
  });

  it("renders a short single as a radio group", async () => {
    draw("how_found");
    await userEvent.click(screen.getByRole("radio", { name: "Google" }));
    expect(latest.how_found).toBe("google");
    await userEvent.click(screen.getByRole("radio", { name: "Lainnya" }));
    expect(latest.how_found).toBe("lainnya");
    expect(screen.getByLabelText(/^Tulis pilihan Lainnya/)).toBeInTheDocument();
  });

  it("renders a long single as a select", async () => {
    const long: Question = {
      id: "many",
      label: "Banyak",
      type: "single",
      required: false,
      allow_other: true,
      options: Array.from({ length: 6 }, (_, i) => ({ value: `v${i}`, label: `Opsi ${i}` })),
    };
    render(<Harness question={long} defaults={{ many: "lainnya" }} />);
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByLabelText(/^Tulis pilihan Lainnya/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Opsi 2" }));
    expect(latest.many).toBe("v2");
  });

  it("renders the asset checklist with a link input per ticked item", async () => {
    draw("assets");
    expect(screen.queryByLabelText(/^Tautan/)).toBeNull();
    await userEvent.click(screen.getByRole("checkbox", { name: "Logo" }));
    await userEvent.type(screen.getByLabelText(/^Tautan Logo/), "https://d.test/x");
    expect(latest.assets).toEqual({ logo: { link: "https://d.test/x" } });
    await userEvent.click(screen.getByRole("checkbox", { name: "Logo" }));
    expect(latest.assets).toEqual({});
  });

  it("renders date or flexible, hiding the picker when flexible", async () => {
    draw("target_launch");
    expect(screen.getByTestId("intake-target_launch-date")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: "Fleksibel" }));
    expect(latest.target_launch).toMatchObject({ flexible: true });
    expect(screen.queryByTestId("intake-target_launch-date")).toBeNull();
  });

  it("renders a Wajib/Pelengkap toggle for each chosen service only", async () => {
    draw("service_priority", { services: ["website", "lainnya"] });
    expect(screen.getAllByRole("radiogroup")).toHaveLength(2);
    const group = screen.getByRole("radiogroup", { name: "Prioritas Website/Platform digital" });
    await userEvent.click(within(group).getByRole("radio", { name: "Pelengkap" }));
    expect(latest.service_priority).toEqual({ website: "pelengkap" });
    expect(screen.getByRole("radiogroup", { name: "Prioritas Lainnya" })).toBeInTheDocument();
  });

  it("renders nothing for priorities before a service is chosen", () => {
    const { container } = draw("service_priority");
    expect(container).toBeEmptyDOMElement();
  });
});
