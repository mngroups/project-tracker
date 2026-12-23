import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SLOTS } from "@/test-utils/intake-form";

import type { Question } from "../../schema";
import { SlotPicker } from "../slot-picker";

const q: Question = {
  id: "meeting_slot",
  label: "Pilih jadwal sesi discovery",
  type: "slot",
  required: false,
};

const draw = (over: Partial<Parameters<typeof SlotPicker>[0]> = {}) => {
  const onChange = vi.fn();
  render(
    <SlotPicker
      q={q}
      value=""
      onChange={onChange}
      state={{ loading: false, data: SLOTS }}
      {...over}
    />
  );
  return onChange;
};

describe("SlotPicker", () => {
  it("shows a skeleton while loading", () => {
    draw({ state: { loading: true } });
    expect(screen.getByTestId("slot-skeleton")).toBeInTheDocument();
  });

  it("groups slots into date chips and lists the first date's times", () => {
    draw();
    const days = within(screen.getByTestId("slot-days"));
    expect(days.getByRole("button", { name: "Selasa, 29 Des" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(days.getByRole("button", { name: "Rabu, 30 Des" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    const times = within(screen.getByTestId("slot-times"));
    expect(times.getAllByRole("button").map((b) => b.textContent)).toEqual(["09.00", "13.00"]);
    expect(screen.getByText("Waktu dalam WIB · durasi 60 menit")).toBeInTheDocument();
  });

  it("selecting a time reports the ISO value; another date swaps the times", async () => {
    const onChange = draw();
    await userEvent.click(screen.getByRole("button", { name: "13.00" }));
    expect(onChange).toHaveBeenCalledWith("2026-12-29T13:00:00+07:00");
    await userEvent.click(screen.getByRole("button", { name: "Rabu, 30 Des" }));
    await userEvent.click(screen.getByRole("button", { name: "10.00" }));
    expect(onChange).toHaveBeenLastCalledWith("2026-12-30T10:00:00+07:00");
  });

  it("highlights the picked time and opens its date", () => {
    draw({ value: "2026-12-30T10:00:00+07:00" });
    expect(screen.getByRole("button", { name: "10.00" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Rabu, 30 Des" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("shows the notice and the error and scrolls to the picker", () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    draw({
      state: {
        loading: false,
        data: SLOTS,
        notice: "Jadwal ini baru saja terisi, pilih jadwal lain",
      },
      error: "Pilih jadwal",
    });
    expect(screen.getAllByRole("alert").map((a) => a.textContent)).toEqual([
      "Jadwal ini baru saja terisi, pilih jadwal lain",
      "Pilih jadwal",
    ]);
    expect(scroll).toHaveBeenCalled();
  });
});
