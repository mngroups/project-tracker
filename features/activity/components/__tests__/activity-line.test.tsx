import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

import type { ActivityItem } from "../../schema";
import { ActivityLine } from "../activity-line";

const base: ActivityItem = {
  id: "a1",
  type: "milestone_approved",
  actor_id: "u1",
  actor_name: "Rina Novita",
  actor_role: "pm",
  created_at: new Date(Date.now() - 2 * 3600_000).toISOString(),
  is_new: false,
  milestone_id: null,
  payload: { title: "Discovery" },
  count: 1,
  children: [],
};

describe("ActivityLine", () => {
  it("renders actor, sentence, initials and relative time", () => {
    renderWithProviders(<ActivityLine item={base} viewerId="u9" />);
    expect(screen.getByText("Rina Novita")).toBeInTheDocument();
    expect(screen.getByText(/menyetujui “Discovery”/)).toBeInTheDocument();
    expect(screen.getByText("RN")).toBeInTheDocument();
    expect(screen.getByText("2 jam lalu")).toBeInTheDocument();
    expect(screen.queryByLabelText("baru")).not.toBeInTheDocument();
  });

  it("says Anda for the viewer and shows the baru dot", () => {
    renderWithProviders(<ActivityLine item={{ ...base, is_new: true }} viewerId="u1" />);
    expect(screen.getByText("Anda")).toBeInTheDocument();
    expect(screen.getByLabelText("baru")).toBeInTheDocument();
  });

  it("shows the note excerpt", () => {
    renderWithProviders(
      <ActivityLine
        item={{ ...base, type: "note_posted", payload: { excerpt: "Login SSO selesai" } }}
        viewerId={null}
      />
    );
    expect(screen.getByText("Login SSO selesai")).toBeInTheDocument();
  });

  it("styles the uploaded file name", () => {
    renderWithProviders(
      <ActivityLine
        item={{ ...base, type: "file_uploaded", payload: { file_name: "w.pdf" } }}
        viewerId={null}
      />
    );
    expect(screen.getByText("w.pdf")).toHaveClass("text-primary");
  });

  it("expands a grouped item to its children", async () => {
    renderWithProviders(
      <ActivityLine
        item={{
          ...base,
          type: "task_completed",
          count: 2,
          payload: {},
          children: [
            { id: "c1", payload: { title: "Mockup" }, created_at: base.created_at },
            { id: "c2", payload: { title: "Prototipe" }, created_at: base.created_at },
          ],
        }}
        viewerId={null}
      />
    );
    expect(screen.getByText("Mockup")).toBeInTheDocument();
    expect(screen.getByText("Prototipe")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sembunyikan detail" }));
    expect(screen.queryByText("Mockup")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tampilkan detail" })).toBeInTheDocument();
  });
});
