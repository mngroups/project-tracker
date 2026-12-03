import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useViewerId, ViewerProvider } from "../viewer-provider";

function Probe() {
  return <p>{useViewerId() ?? "none"}</p>;
}

describe("ViewerProvider", () => {
  it("exposes the user id", () => {
    render(
      <ViewerProvider userId="u1">
        <Probe />
      </ViewerProvider>
    );
    expect(screen.getByText("u1")).toBeInTheDocument();
  });
  it("defaults to null", () => {
    render(<Probe />);
    expect(screen.getByText("none")).toBeInTheDocument();
  });
});
