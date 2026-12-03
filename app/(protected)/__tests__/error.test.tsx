import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ProtectedError from "../error";

describe("protected error boundary", () => {
  it("offers a retry", async () => {
    const reset = vi.fn();
    render(<ProtectedError error={new Error("x")} reset={reset} />);
    expect(screen.getByText("Terjadi kesalahan saat memuat halaman")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(reset).toHaveBeenCalled();
  });
});
