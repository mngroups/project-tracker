import { PermissionsProvider } from "@mono/auth/react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test-utils/render";

const getHomeAction = vi.fn();
vi.mock("../../actions/home.actions", () => ({ getHomeAction }));
const markAllSeenAction = vi.fn();
vi.mock("@/features/activity/actions/activity.actions", () => ({ markAllSeenAction }));
vi.mock("@/features/notifications/hooks/use-notifications", () => ({
  NOTIFICATIONS_KEY: ["notifications"],
}));

const { HomePage } = await import("../home-page");

/** The update card is the project link that carries the "N baru" badge (next/link is mocked). */
const updateCard = async () => {
  await screen.findByText("6 baru");
  return [...document.querySelectorAll<HTMLAnchorElement>('a[href="/projects/p1"]')].find((a) =>
    a.textContent?.includes("6 baru")
  ) as HTMLAnchorElement;
};

const LONG_NAME = "Portal Klien ".repeat(12).trim().slice(0, 150).trim();

const note = {
  id: "n1",
  author_name: "Rina Novita",
  author_role: "Project Manager",
  body: "Login SSO sudah selesai.",
  created_at: "2026-11-22T01:00:00Z",
  updated_at: "2026-11-22T01:00:00Z",
  can_edit: false,
};

function project(over: Record<string, unknown> = {}) {
  return {
    id: "p1",
    code: "PRJ-1",
    name: "Portal Klien",
    status: "in_progress",
    health: "on_track",
    pm_name: "Rina",
    progress: 68,
    progress_delta: 12,
    unseen_count: 6,
    next_milestone: { title: "Pengembangan", due_date: "2026-12-12" },
    latest_note: note,
    latest_update: null,
    ...over,
  };
}

const lateUpdate = {
  week_start: "2026-11-16",
  summary: {
    tasks_done: 2,
    files_added: 1,
    milestones: [
      { title: "Integrasi API", type: "milestone_started" },
      { title: "Desain", type: "milestone_submitted" },
    ],
    progress: 31,
    progress_delta: 4,
    forecast: { kind: "late", date: "2026-12-18", days_late: 9, severe: false },
    empty: false,
  },
  notes: [],
};

function home(over: Record<string, unknown> = {}) {
  return {
    awaiting: [
      {
        project_id: "p1",
        project_name: "Portal Klien",
        milestone_id: "m1",
        milestone_title: "Desain UI & Prototipe",
        due_date: "2026-11-26",
        submitted_at: "2026-11-20T01:00:00Z",
        submitted_by_name: "Rina",
      },
    ],
    projects: [
      project(),
      project({
        id: "p2",
        name: "Aplikasi Mobile",
        health: "at_risk",
        progress: 31,
        progress_delta: 4,
        unseen_count: 0,
        latest_note: null,
        latest_update: lateUpdate,
      }),
    ],
    insights: {
      tasks_done_week: 6,
      files_added_week: 2,
      on_target: 1,
      late: 1,
      active: 2,
      forecastable: 2,
    },
    ...over,
  };
}

function renderPage(permissions: string[] = ["project:view", "project.milestone:approve"]) {
  return renderWithProviders(
    <PermissionsProvider permissions={permissions}>
      <HomePage userName="Budi" />
    </PermissionsProvider>
  );
}

describe("HomePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    // The first-visit welcome is covered on its own below.
    localStorage.setItem("pt-welcome-dismissed:anon", "1");
    getHomeAction.mockResolvedValue(home());
  });

  it("shows a skeleton while loading", () => {
    getHomeAction.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByTestId("home-skeleton")).toBeInTheDocument();
  });

  it("greets by name with the active and action counts", async () => {
    renderPage();
    expect(
      await screen.findByRole("heading", { level: 1, name: /^Selamat .+, Budi$/ })
    ).toBeInTheDocument();
    expect(screen.getByText(/2 project aktif/)).toBeInTheDocument();
    expect(screen.getByText(/1 perlu tindakan Anda/)).toBeInTheDocument();
  });

  it("shows a UAT card with the schedule and a Gabung meeting link", async () => {
    const base = home().awaiting[0];
    getHomeAction.mockResolvedValue(
      home({
        awaiting: [
          {
            ...base,
            uat: {
              starts_at: "2026-12-03T07:00:00.000Z",
              meeting_url: "https://meet.example/abc",
              staging_url: null,
              round: 1,
            },
          },
        ],
      })
    );
    renderPage();
    expect(await screen.findByText(/UAT Desain UI & Prototipe · Kamis, 3 Des/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Gabung meeting/ })).toHaveAttribute(
      "href",
      "https://meet.example/abc"
    );
    expect(screen.getByRole("link", { name: /Tinjau/ })).toBeInTheDocument();
  });

  it("does not link an unsafe meeting URL on the UAT card", async () => {
    const base = home().awaiting[0];
    getHomeAction.mockResolvedValue(
      home({
        awaiting: [
          {
            ...base,
            uat: {
              starts_at: "2026-12-03T07:00:00.000Z",
              meeting_url: "javascript:x",
              staging_url: null,
              round: 1,
            },
          },
        ],
      })
    );
    renderPage();
    await screen.findByText(/UAT Desain UI/);
    expect(screen.queryByRole("link", { name: /Gabung meeting/ })).not.toBeInTheDocument();
  });

  it("lists the approval action with its deep link for an approver", async () => {
    renderPage();
    expect(await screen.findByText(/Setujui milestone/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Tinjau/ })).toHaveAttribute(
      "href",
      "/projects/p1?tab=milestone&modal=approval&target=m1"
    );
  });

  it("labels each review link with its milestone and offers both CSS-switched captions", async () => {
    renderPage();
    const link = await screen.findByRole("link", { name: "Tinjau Desain UI & Prototipe" });
    expect(link).toHaveAccessibleName(/^Tinjau .+/);
    expect(link).toHaveTextContent("Tinjau");
    expect(link).toHaveTextContent("Tinjau sekarang");
  });

  it("starts the updates in the first grid row for a non-approver", async () => {
    renderPage(["project:view"]);
    const updates = await screen.findByTestId("home-updates");
    expect(updates).toHaveClass("md:row-start-1");
    expect(updates).not.toHaveClass("md:row-start-2");
  });

  it("keeps the updates below the action list for an approver", async () => {
    renderPage();
    expect(await screen.findByTestId("home-updates")).toHaveClass("md:row-start-2");
  });

  it("hides the action section for a non-approver", async () => {
    renderPage(["project:view"]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByText(/Perlu tindakan Anda/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Tinjau/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/perlu tindakan Anda/)).not.toBeInTheDocument();
  });

  it("shows the empty copy when nothing awaits an approver", async () => {
    getHomeAction.mockResolvedValue(home({ awaiting: [] }));
    renderPage();
    expect(
      await screen.findByText("Tidak ada yang perlu Anda lakukan saat ini")
    ).toBeInTheDocument();
  });

  it("shows the insight values and a forecast line", async () => {
    renderPage();
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByRole("heading", { name: "7 hari terakhir" })).toBeInTheDocument();
    expect(screen.getByText("task selesai").previousElementSibling).toHaveTextContent("6");
    expect(screen.getByText("file baru").previousElementSibling).toHaveTextContent("2");
    expect(screen.getByText(/project diperkirakan selesai tepat waktu/)).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
  });

  it("does not count projects without enough history against the forecast", async () => {
    getHomeAction.mockResolvedValue(
      home({
        insights: {
          tasks_done_week: 0,
          files_added_week: 0,
          on_target: 0,
          late: 0,
          active: 4,
          forecastable: 0,
        },
      })
    );
    renderPage();
    expect(
      await screen.findByText("Perkiraan selesai muncul setelah 7 hari data")
    ).toBeInTheDocument();
    expect(screen.queryByText("0/4")).not.toBeInTheDocument();
  });

  it("renders the note, the auto summary, chips and the project panel", async () => {
    renderPage();
    expect(await updateCard()).toBeDefined();
    expect(screen.getByRole("heading", { name: "Project Anda" })).toBeInTheDocument();
    expect(screen.getByText("Login SSO sudah selesai.")).toBeInTheDocument();
    expect(screen.getByText("Rina Novita")).toBeInTheDocument();
    expect(screen.getByText(/Project Manager · /)).toBeInTheDocument();
    expect(screen.getByText("6 baru")).toBeInTheDocument();
    expect(screen.getByText("Sesuai jadwal")).toBeInTheDocument();
    expect(screen.getByText(/\+12% dalam 7 hari/)).toBeInTheDocument();
    expect(screen.getByText(/Ringkasan pekan 16–22 Nov/i)).toBeInTheDocument();
    expect(screen.getByText(/Diperkirakan selesai 18 Des/)).toBeInTheDocument();
    expect(screen.getByText("2 task selesai")).toBeInTheDocument();
    expect(screen.getByText("1 milestone diajukan")).toBeInTheDocument();
    expect(screen.getAllByText(/Berikutnya: Pengembangan · 12 Des/).length).toBeGreaterThan(0);
  });

  it("falls back to the no-change line when a project has no update", async () => {
    getHomeAction.mockResolvedValue(
      home({ projects: [project({ latest_note: null, unseen_count: 0, progress_delta: null })] })
    );
    renderPage();
    expect(await screen.findByText("Belum ada kabar terbaru")).toBeInTheDocument();
  });

  it("links the whole card to the project and clamps a 150-char name", async () => {
    getHomeAction.mockResolvedValue(home({ projects: [project({ name: LONG_NAME })] }));
    renderPage();
    const link = await updateCard();
    const name = within(link as HTMLElement).getByText(LONG_NAME);
    expect(name).toHaveClass("break-words", "line-clamp-2");
  });

  it("marks everything read", async () => {
    markAllSeenAction.mockResolvedValue(null);
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Tandai semua dibaca" }));
    await waitFor(() => expect(markAllSeenAction).toHaveBeenCalled());
  });

  it("omits the mark-read button when nothing is unseen", async () => {
    getHomeAction.mockResolvedValue(home({ projects: [project({ unseen_count: 0 })] }));
    renderPage();
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: "Tandai semua dibaca" })).not.toBeInTheDocument();
  });

  it("welcomes a client on the first visit until dismissed", async () => {
    localStorage.clear();
    const { unmount } = renderPage(["project:view", "project.milestone:approve"]);
    expect(
      await screen.findByRole("heading", { name: /Selamat datang di Project Tracker/ })
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Mengerti" }));
    expect(screen.queryByRole("heading", { name: /Selamat datang/ })).not.toBeInTheDocument();
    unmount();
    renderPage(["project:view"]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("heading", { name: /Selamat datang/ })).not.toBeInTheDocument();
  });

  it("closes the welcome with the × button and never shows it to a manager", async () => {
    localStorage.clear();
    const { unmount } = renderPage(["project:view"]);
    await userEvent.click(await screen.findByRole("button", { name: "Tutup sambutan" }));
    expect(localStorage.getItem("pt-welcome-dismissed:anon")).toBe("1");
    unmount();
    localStorage.clear();
    renderPage(["project:all"]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("heading", { name: /Selamat datang/ })).not.toBeInTheDocument();
  });

  it("explains an empty project list", async () => {
    getHomeAction.mockResolvedValue(home({ awaiting: [], projects: [] }));
    renderPage();
    expect(await screen.findByText(/Belum ada project/)).toBeInTheDocument();
  });
});
