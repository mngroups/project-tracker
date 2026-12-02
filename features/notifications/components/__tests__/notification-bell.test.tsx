import { PermissionsProvider } from "@mono/auth/react";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/render";

const push = vi.fn();
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push }),
}));
const notifications = { data: undefined as unknown, isLoading: false };
vi.mock("../../hooks/use-notifications", () => ({ useNotifications: () => notifications }));
const home = { data: undefined as unknown };
const useHome = vi.fn((_opts?: unknown) => home);
vi.mock("@/features/home/hooks/use-home", () => ({ useHome }));
const markSeen = vi.fn();
const markAll = vi.fn();
vi.mock("@/features/activity/hooks/use-activity", () => ({
  useMarkSeen: (projectId: string) => ({ mutate: () => markSeen(projectId) }),
  useMarkAllSeen: () => ({ mutate: markAll }),
}));
const now = { value: new Date("2026-11-26T02:00:00Z") }; // Thursday
vi.useFakeTimers({ toFake: ["Date"] });

const { NotificationBell } = await import("../notification-bell");
const { NotificationsPage } = await import("../notifications-page");

const item = (id: string, over = {}) => ({
  id,
  type: "milestone_approved",
  actor_name: "Budi Santoso",
  actor_role: "Klien",
  created_at: "2026-11-26T01:00:00Z",
  project_id: `p${id}`,
  project_name: `Proyek ${id}`,
  milestone_id: "m1",
  payload: { title: "Discovery" },
  href: `/projects/p${id}`,
  ...over,
});
const proj = (name: string, latest_note: unknown = null) => ({
  id: name,
  name,
  status: "in_progress",
  latest_note,
});

function setup(permissions: string[] = ["project:view"]) {
  return renderWithProviders(
    <PermissionsProvider permissions={permissions} routes={{}}>
      <NotificationBell />
    </PermissionsProvider>
  );
}
const open = () => fireEvent.click(screen.getByRole("button", { name: /notifikasi/i }));

describe("NotificationBell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.setSystemTime(now.value);
    notifications.data = { items: [], unseen_count: 0 };
    notifications.isLoading = false;
    home.data = undefined;
  });

  it("has no badge at zero and shows the empty state", () => {
    setup();
    expect(screen.getByRole("button", { name: "Notifikasi" })).toBeInTheDocument();
    expect(screen.queryByTestId("notification-badge")).not.toBeInTheDocument();
    open();
    expect(
      screen.getByText("Semua sudah terbaca. Kabar baru akan muncul di sini.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tandai semua dibaca" })).not.toBeInTheDocument();
  });

  it("lists decisions awaiting the viewer first and counts them in the badge", () => {
    notifications.data = {
      awaiting: [
        {
          project_id: "p1",
          project_name: "Portal Klien",
          milestone_id: "m1",
          milestone_title: "Desain UI",
          due_date: "2026-12-05",
          href: "/projects/p1?tab=milestone&modal=approval&target=m1",
        },
      ],
      items: [item("2")],
      unseen_count: 1,
    };
    setup();
    expect(screen.getByRole("button", { name: "Notifikasi, 2 baru" })).toBeInTheDocument();
    open();
    expect(screen.getByText("Perlu tindakan Anda")).toBeInTheDocument();
    expect(screen.getByText(/Portal Klien · tenggat 5 Des/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("“Desain UI”"));
    expect(push).toHaveBeenCalledWith("/projects/p1?tab=milestone&modal=approval&target=m1");
  });

  it("lists upcoming UAT with the 1-hour reminder, a meeting link and counts in the badge", () => {
    notifications.data = {
      uat_upcoming: [
        {
          session_id: "s1",
          project_id: "p1",
          project_name: "Portal Klien",
          milestone_id: "m1",
          milestone_title: "Sprint 2",
          round: 1,
          starts_at: "2026-11-26T03:00:00Z",
          meeting_url: "https://meet.example/abc",
          staging_url: null,
          starts_in_minutes: 60,
          soon: true,
          label: "Mulai 1 jam lagi",
          href: "/projects/p1?tab=milestone&modal=approval&target=m1",
        },
        {
          session_id: "s2",
          project_id: "p2",
          project_name: "Aplikasi",
          milestone_id: "m2",
          milestone_title: "Sprint 3",
          round: 1,
          starts_at: "2026-11-27T01:00:00Z",
          meeting_url: null,
          staging_url: null,
          starts_in_minutes: 1380,
          soon: false,
          label: "Mulai dalam 24 jam",
          href: "/projects/p2",
        },
      ],
      items: [],
      unseen_count: 0,
    };
    setup();
    expect(screen.getByRole("button", { name: "Notifikasi, 2 baru" })).toBeInTheDocument();
    open();
    expect(screen.getByText("UAT mendatang")).toBeInTheDocument();
    expect(screen.getByText(/UAT dimulai 1 jam lagi/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Gabung meeting" })).toHaveLength(1);
    fireEvent.click(screen.getByText("“Sprint 2”"));
    expect(push).toHaveBeenCalledWith("/projects/p1?tab=milestone&modal=approval&target=m1");
  });

  it("counts a milestone once when it is both upcoming UAT and awaiting, and hides unsafe meeting links", () => {
    notifications.data = {
      awaiting: [
        {
          project_id: "p1",
          project_name: "Portal Klien",
          milestone_id: "m1",
          milestone_title: "Sprint 2",
          due_date: null,
          href: "/projects/p1",
        },
      ],
      uat_upcoming: [
        {
          session_id: "s1",
          project_id: "p1",
          project_name: "Portal Klien",
          milestone_id: "m1",
          milestone_title: "Sprint 2",
          round: 1,
          starts_at: "2026-11-26T03:00:00Z",
          meeting_url: "javascript:alert(1)",
          staging_url: null,
          starts_in_minutes: 60,
          soon: true,
          label: "Mulai 1 jam lagi",
          href: "/projects/p1",
        },
      ],
      items: [],
      unseen_count: 0,
    };
    setup();
    expect(screen.getByRole("button", { name: "Notifikasi, 1 baru" })).toBeInTheDocument();
    open();
    expect(screen.queryByRole("link", { name: "Gabung meeting" })).not.toBeInTheDocument();
  });

  it("shows new intakes in their own section, counted in the badge", () => {
    notifications.data = {
      intakes_pending: [
        {
          id: "i1",
          company_name: "PT Rudi Jaya",
          project_title: "Toko online",
          submitted_at: "2026-11-26T01:00:00Z",
          href: "/calon-project/i1",
        },
      ],
      items: [],
      unseen_count: 0,
    };
    setup(["project.intake:manage"]);
    expect(screen.getByRole("button", { name: "Notifikasi, 1 baru" })).toBeInTheDocument();
    open();
    expect(screen.getByText("Calon project baru")).toBeInTheDocument();
    expect(screen.getByText(/Diajukan 1 jam lalu/)).toBeInTheDocument();
    expect(
      screen.queryByText("Semua sudah terbaca. Kabar baru akan muncul di sini.")
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("PT Rudi Jaya"));
    expect(push).toHaveBeenCalledWith("/calon-project/i1");
  });

  it("omits the intake section when there are none", () => {
    setup();
    open();
    expect(screen.queryByText("Calon project baru")).not.toBeInTheDocument();
  });

  it("shows the same list as a page for the mobile Notifikasi tab", () => {
    notifications.data = { items: [item("3")], unseen_count: 1 };
    renderWithProviders(
      <PermissionsProvider permissions={["project:view"]} routes={{}}>
        <NotificationsPage />
      </PermissionsProvider>
    );
    expect(screen.getByRole("heading", { name: "Notifikasi" })).toBeInTheDocument();
    expect(screen.getByText("Proyek 3 · 1 jam lalu", { exact: false })).toBeInTheDocument();
  });

  it("announces the unseen count in the trigger label", () => {
    notifications.data = { items: [], unseen_count: 4 };
    const view = setup();
    expect(screen.getByRole("button", { name: "Notifikasi, 4 baru" })).toBeInTheDocument();
    view.unmount();
    notifications.data = { items: [], unseen_count: 25 };
    setup();
    expect(screen.getByRole("button", { name: "Notifikasi, 9+ baru" })).toBeInTheDocument();
  });

  it("only loads the home snapshot for managers", () => {
    setup(["project:view"]);
    expect(useHome).toHaveBeenLastCalledWith({ enabled: false });
    setup(["project:manage"]);
    expect(useHome).toHaveBeenLastCalledWith({ enabled: true });
  });

  it("shows the count and caps it at 9+", () => {
    notifications.data = { items: [], unseen_count: 4 };
    const view = setup();
    expect(screen.getByTestId("notification-badge")).toHaveTextContent("4");
    view.unmount();
    notifications.data = { items: [], unseen_count: 25 };
    setup();
    expect(screen.getByTestId("notification-badge")).toHaveTextContent("9+");
  });

  it("renders a skeleton while loading", () => {
    notifications.data = undefined;
    notifications.isLoading = true;
    setup();
    open();
    expect(screen.queryByText(/memuat/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("notification-skeleton")).toBeInTheDocument();
  });

  it("lists items and deep-links + marks the project seen on click", async () => {
    notifications.data = { items: [item("1"), item("2")], unseen_count: 2 };
    setup();
    open();
    expect(screen.getAllByText("Budi Santoso")).toHaveLength(2);
    expect(screen.getAllByText(/menyetujui/).length).toBe(2);
    expect(screen.getByText(/Proyek 1 ·/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Proyek 2/ }));
    expect(push).toHaveBeenCalledWith("/projects/p2");
    expect(markSeen).toHaveBeenCalledWith("p2");
    await waitFor(() => expect(screen.queryByText(/Proyek 2 ·/)).not.toBeInTheDocument());
  });

  it("marks everything seen", () => {
    notifications.data = { items: [item("1")], unseen_count: 1 };
    setup();
    open();
    fireEvent.click(screen.getByRole("button", { name: "Tandai semua dibaca" }));
    expect(markAll).toHaveBeenCalled();
  });

  describe("Friday nudge", () => {
    const friday = new Date("2026-11-27T02:00:00Z");
    it("shows missing-note projects to a manager on Friday and counts them", () => {
      vi.setSystemTime(friday);
      home.data = {
        projects: [proj("Alpha"), proj("Beta", { created_at: "2026-11-25T02:00:00Z" })],
      };
      setup(["project:manage"]);
      expect(screen.getByTestId("notification-badge")).toHaveTextContent("1");
      open();
      expect(screen.getByText("Belum ada catatan minggu ini untuk Alpha")).toBeInTheDocument();
      expect(screen.queryByText(/untuk Beta/)).not.toBeInTheDocument();
      expect(
        screen.queryByText("Semua sudah terbaca. Kabar baru akan muncul di sini.")
      ).not.toBeInTheDocument();
    });

    it("clicking a nudge opens the project", () => {
      vi.setSystemTime(friday);
      home.data = { projects: [proj("Alpha")] };
      setup(["project:manage"]);
      open();
      fireEvent.click(screen.getByRole("button", { name: /Belum ada catatan/ }));
      expect(push).toHaveBeenCalledWith("/projects/Alpha");
    });

    it("is hidden for non-managers and on other days", () => {
      vi.setSystemTime(friday);
      home.data = { projects: [proj("Alpha")] };
      const view = setup(["project:view"]);
      open();
      expect(screen.queryByText(/Belum ada catatan/)).toBeNull();
      view.unmount();
      vi.setSystemTime(now.value);
      setup(["project:manage"]);
      open();
      expect(screen.queryByText(/Belum ada catatan/)).toBeNull();
    });
  });
});
