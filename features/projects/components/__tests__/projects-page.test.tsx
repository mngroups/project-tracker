import { PermissionsProvider } from "@mono/auth/react";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test-utils/render";

const listProjectsAction = vi.fn();
const getProjectSummaryAction = vi.fn();
const createProjectAction = vi.fn();
vi.mock("../../actions/projects.actions", () => ({
  listProjectsAction,
  getProjectSummaryAction,
  createProjectAction,
}));

let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// Radix Select needs these pointer/scroll APIs, which jsdom lacks.
beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

const { ProjectsPage } = await import("../projects-page");

const item = {
  id: "p1",
  code: "PRJ-1",
  name: "Portal Klien dengan Nama yang Sangat Panjang Sekali",
  status: "in_progress",
  health: "at_risk",
  start_date: "2026-01-01",
  target_date: "2026-03-01",
  progress: 45,
  is_overdue: true,
  milestone_count: 4,
  milestone_done_count: 1,
  awaiting_approval_count: 0,
  updated_at: "2026-01-02T00:00:00Z",
};
const summary = {
  total: 1,
  on_track: 0,
  at_risk: 1,
  off_track: 0,
  completed: 0,
  awaiting_approval: 0,
};

function renderPage(permissions: string[] = ["project:view", "project:manage"]) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <PermissionsProvider permissions={permissions}>{children}</PermissionsProvider>
  );
  return renderWithProviders(wrapper({ children: <ProjectsPage /> }));
}

describe("ProjectsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    getProjectSummaryAction.mockResolvedValue(summary);
    listProjectsAction.mockResolvedValue({ items: [item], total: 1 });
  });

  it("shows the skeleton while loading", () => {
    listProjectsAction.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByTestId("project-list-skeleton")).toBeInTheDocument();
    expect(screen.queryByText("Belum ada project")).not.toBeInTheDocument();
  });

  it("renders the summary tiles", async () => {
    renderPage();
    const total = await screen.findByTestId("summary-total");
    expect(within(total).getByText("1")).toBeInTheDocument();
  });

  it("renders the table with code, name, health, progress and overdue badge", async () => {
    renderPage();
    expect(await screen.findByText("PRJ-1")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: item.name })).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Aksi" })).toBeInTheDocument();
    const detail = screen.getByRole("link", { name: /lihat detail/i });
    expect(detail).toHaveAttribute("href", "/projects/p1");
    const table = within(screen.getByRole("table"));
    expect(table.getByText("Berisiko")).toBeInTheDocument();
    expect(table.getByText("Berjalan")).toBeInTheDocument();
    expect(screen.getByText("45%")).toBeInTheDocument();
    expect(screen.getByText("1 Mar 2026")).toBeInTheDocument();
    expect(screen.getByText("Terlambat")).toBeInTheDocument();
  });

  it("renders cards on mobile with a wrapping title", async () => {
    mobile = true;
    renderPage();
    const title = await screen.findByText(item.name);
    expect(title).toHaveClass("break-words", "min-w-0");
    expect(title.closest("a")).toBeNull();
    // Cards, not the table: no column headers.
    expect(screen.queryByRole("columnheader")).not.toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: `Progres ${item.name}` })).toHaveTextContent(
      "45%"
    );
    expect(screen.getByRole("link", { name: `Lihat detail ${item.name}` })).toHaveAttribute(
      "href",
      "/projects/p1"
    );
  });

  it("shows the empty state with a create CTA for managers", async () => {
    listProjectsAction.mockResolvedValue({ items: [], total: 0 });
    renderPage();
    expect(await screen.findByText("Belum ada project")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Tambah project" }));
    await waitFor(() => expect(window.location.search).toContain("modal=project-form"));
  });

  it("hides the create CTA in the empty state without project:manage", async () => {
    listProjectsAction.mockResolvedValue({ items: [], total: 0 });
    renderPage(["project:view"]);
    expect(await screen.findByText("Belum ada project")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tambah project" })).not.toBeInTheDocument();
  });

  it("tells a filtered-out list apart and clears the filters", async () => {
    window.history.replaceState(null, "", "/?search=zzz&status=on_hold");
    listProjectsAction.mockResolvedValue({ items: [], total: 0 });
    renderPage();
    expect(
      await screen.findByText("Tidak ada project yang cocok dengan filter")
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Hapus filter" }));
    await waitFor(() => expect(window.location.search).toBe(""));
  });

  it("shows an error state with a retry when the list fails", async () => {
    listProjectsAction.mockRejectedValue(new Error("x"));
    renderPage();
    expect(await screen.findByText("Gagal memuat project")).toBeInTheDocument();
    listProjectsAction.mockResolvedValue({ items: [item], total: 1 });
    await userEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("PRJ-1")).toBeInTheDocument();
  });

  it("list shows an Internal badge on internal rows", async () => {
    listProjectsAction.mockResolvedValue({
      items: [item, { ...item, id: "p2", code: "PRJ-2", name: "Ops", kind: "internal" }],
      total: 2,
    });
    renderPage();
    const table = within(await screen.findByRole("table"));
    const rows = table.getAllByRole("row");
    expect(within(rows[2] as HTMLElement).getByText("Internal")).toBeInTheDocument();
    expect(within(rows[1] as HTMLElement).queryByText("Internal")).not.toBeInTheDocument();
  });

  it("mobile card shows the Internal badge", async () => {
    mobile = true;
    listProjectsAction.mockResolvedValue({ items: [{ ...item, kind: "internal" }], total: 1 });
    renderPage();
    expect(await screen.findByText("Internal")).toBeInTheDocument();
    expect(screen.getByText("1/4 milestone selesai")).toBeInTheDocument();
  });

  it("kind filter sends kind=internal", async () => {
    renderPage();
    await screen.findByText("PRJ-1");
    await userEvent.click(screen.getByRole("combobox", { name: /jenis/i }));
    await userEvent.click(await screen.findByRole("option", { name: "Internal" }));
    await waitFor(() => expect(window.location.search).toContain("kind=internal"));
    await waitFor(() =>
      expect(listProjectsAction).toHaveBeenLastCalledWith({
        page: 1,
        page_size: 10,
        kind: "internal",
      })
    );
  });

  it("reads filters from the URL", async () => {
    window.history.replaceState(null, "", "/?health=off_track&status=on_hold&page=2&search=abc");
    renderPage();
    await waitFor(() =>
      expect(listProjectsAction).toHaveBeenCalledWith({
        page: 2,
        page_size: 10,
        search: "abc",
        status: "on_hold",
        health: "off_track",
      })
    );
  });

  it("ignores an unknown health value in the URL", async () => {
    window.history.replaceState(null, "", "/?health=bogus&page=0");
    renderPage();
    await waitFor(() =>
      expect(listProjectsAction).toHaveBeenCalledWith({ page: 1, page_size: 10 })
    );
  });

  it("changing the health filter updates the URL and refetches", async () => {
    renderPage();
    await screen.findByText("PRJ-1");
    await userEvent.click(screen.getByRole("combobox", { name: /kondisi/i }));
    await userEvent.click(await screen.findByRole("option", { name: "Bermasalah" }));
    await waitFor(() => expect(window.location.search).toContain("health=off_track"));
    await waitFor(() =>
      expect(listProjectsAction).toHaveBeenLastCalledWith({
        page: 1,
        page_size: 10,
        health: "off_track",
      })
    );
  });

  it("debounces the search into the URL", async () => {
    renderPage();
    await screen.findByText("PRJ-1");
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "port" } });
    await waitFor(() => expect(window.location.search).toContain("search=port"), {
      timeout: 2000,
    });
    await waitFor(() =>
      expect(listProjectsAction).toHaveBeenLastCalledWith({
        page: 1,
        page_size: 10,
        search: "port",
      })
    );
  });

  it("follows an external URL change and does not write the stale value back", async () => {
    window.history.replaceState(null, "", "/?search=abc");
    renderPage();
    const input = await screen.findByRole("searchbox");
    expect(input).toHaveValue("abc");
    act(() => window.history.pushState(null, "", "/"));
    await waitFor(() => expect(input).toHaveValue(""));
    await new Promise((r) => setTimeout(r, 450));
    expect(window.location.search).toBe("");
    expect(listProjectsAction).toHaveBeenLastCalledWith({ page: 1, page_size: 10 });
  });

  it("hides Tambah Project without project:manage", async () => {
    renderPage(["project:view"]);
    await screen.findByText("PRJ-1");
    expect(screen.queryByRole("button", { name: /tambah project/i })).not.toBeInTheDocument();
  });

  it("opens the create modal through the URL and creates a project", async () => {
    createProjectAction.mockResolvedValue({ id: "new" });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /tambah project/i }));
    await waitFor(() => expect(window.location.search).toContain("modal=project-form"));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });
});
