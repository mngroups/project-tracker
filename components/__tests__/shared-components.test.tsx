import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { avatarTone, initials, NameAvatar } from "../name-avatar";
import { ProgressRing } from "../progress-ring";
import { SectionTitle } from "../section-title";

describe("ProgressRing", () => {
  it("clamps and rounds the value and exposes it as a progressbar", () => {
    render(<ProgressRing value={142.4} label="Progres Portal" />);
    const bar = screen.getByRole("progressbar", { name: "Progres Portal" });
    expect(bar).toHaveAttribute("aria-valuenow", "100");
    expect(bar).toHaveTextContent("100%");
  });

  it("renders every size", () => {
    const { rerender } = render(<ProgressRing value={-3} size="sm" />);
    expect(screen.getByRole("progressbar")).toHaveTextContent("0%");
    rerender(<ProgressRing value={50} size="lg" />);
    expect(screen.getByRole("progressbar")).toHaveTextContent("50%");
    rerender(<ProgressRing value={70} size="hero" />);
    expect(screen.getByRole("progressbar")).toHaveClass("size-16", "md:size-24");
  });
});

describe("NameAvatar", () => {
  it("shows up to two initials with a stable colour", () => {
    expect(initials("rina  novita sari")).toBe("RN");
    expect(avatarTone("Rina Novita")).toBe(avatarTone("Rina Novita"));
    const { container } = render(<NameAvatar name="Budi Santoso" size="lg" />);
    expect(container).toHaveTextContent("BS");
  });

  it("falls back to ? for an empty name", () => {
    const { container } = render(<NameAvatar name=" " />);
    expect(container).toHaveTextContent("?");
  });
});

describe("SectionTitle", () => {
  it("renders a heading", () => {
    render(<SectionTitle id="x">Kabar terbaru</SectionTitle>);
    expect(screen.getByRole("heading", { name: "Kabar terbaru" })).toHaveAttribute("id", "x");
  });
});
