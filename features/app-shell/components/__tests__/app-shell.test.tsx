import { PermissionsProvider } from "@mono/auth/react";
import type { AppShellProps } from "@mono/ui";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ROUTE_PERMISSIONS } from "@/lib/permissions/routes";

const logout = vi.fn();
vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({ login: vi.fn(), isLoggingIn: false, logout, isLoggingOut: false }),
}));
let pathname = "/projects";
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => pathname,
}));
vi.mock("@mono/ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@mono/ui")>();
  return {
    ...actual,
    AppShell: ({
      menu,
      bottomNav,
      onLogout,
      onOpenChange,
      pathname,
      user,
      headerActions,
      children,
    }: AppShellProps) => (
      <div data-pathname={pathname}>
        <nav aria-label="Menu">
          {menu.map((item) => (
            <span key={item.label}>{item.label}</span>
          ))}
        </nav>
        <nav aria-label="Navigasi mobile">
          {bottomNav?.map((item) => (
            <span key={item.href}>
              {item.label}
              {item.badge ? ` (${item.badge})` : ""}
            </span>
          ))}
        </nav>
        <button type="button" onClick={onLogout}>
          Keluar
        </button>
        <button type="button" onClick={() => onOpenChange?.(false)}>
          Ciutkan sidebar
        </button>
        <p>{user?.description}</p>
        {headerActions && <header>{headerActions}</header>}
        {children}
      </div>
    ),
  };
});

vi.mock("@/features/notifications/components/notification-bell", () => ({
  NotificationBell: () => <span>bell</span>,
}));
let unread = 3;
vi.mock("@/features/notifications/hooks/use-notification-feed", () => ({
  useNotificationFeed: () => ({ count: unread }),
}));
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { AppShell } = await import("../app-shell");

function renderShell(permissions: string[] | null) {
  return render(
    <PermissionsProvider permissions={permissions} routes={ROUTE_PERMISSIONS}>
      <AppShell defaultOpen userName="budi" roleLabel="Klien">
        <p>page</p>
      </AppShell>
    </PermissionsProvider>
  );
}

describe("AppShell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pathname = "/projects";
    unread = 3;
    mobile = false;
    document.cookie = "sidebar_state=; max-age=0";
  });

  it("renders the accessible menu, mobile tab and page", () => {
    renderShell(["project:view"]);
    expect(screen.getByText("page")).toBeInTheDocument();
    expect(
      within(screen.getByRole("navigation", { name: "Menu" })).getByText("Project")
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("navigation", { name: "Navigasi mobile" })).getByText("Project")
    ).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Menu" }).parentElement).toHaveAttribute(
      "data-pathname",
      "/projects"
    );
  });

  it("passes the role label and the bell to the shell", () => {
    renderShell(["project:view"]);
    expect(screen.getByText("Klien")).toBeInTheDocument();
    expect(within(screen.getByRole("banner")).getByText("bell")).toBeInTheDocument();
  });

  it("adds the Notifikasi tab with the unread badge to the mobile nav only", () => {
    renderShell(["project:view"]);
    const mobileNav = screen.getByRole("navigation", { name: "Navigasi mobile" });
    expect(within(mobileNav).getByText("Notifikasi (3)")).toBeInTheDocument();
    expect(
      within(screen.getByRole("navigation", { name: "Menu" })).queryByText(/Notifikasi/)
    ).not.toBeInTheDocument();
  });

  it("drops the header bell on a phone: the tab replaces it", () => {
    mobile = true;
    unread = 0;
    renderShell(["project:view"]);
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    expect(screen.getByText("Notifikasi")).toBeInTheDocument();
  });

  it("hides entries the user can't open, but always lists the Handbook", () => {
    renderShell([]);
    expect(screen.queryByText("Project")).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("navigation", { name: "Menu" })).getByText("Handbook")
    ).toBeInTheDocument();
  });

  it("lists Pengaturan only for the billing team", () => {
    const { unmount } = renderShell(["project:view"]);
    expect(screen.queryByText("Pengaturan")).not.toBeInTheDocument();
    unmount();
    renderShell(["project:view", "project.billing:manage"]);
    const menu = screen.getByRole("navigation", { name: "Menu" });
    expect(within(menu).getByText("Pengaturan")).toBeInTheDocument();
  });

  it("keeps Bukti potong out of the mobile tabs, so Notifikasi stays", () => {
    renderShell(["project:view", "project.intake:manage", "project.billing:manage"]);
    expect(
      within(screen.getByRole("navigation", { name: "Menu" })).getByText("Bukti potong")
    ).toBeInTheDocument();
    const mobileNav = screen.getByRole("navigation", { name: "Navigasi mobile" });
    expect(within(mobileNav).queryByText("Bukti potong")).not.toBeInTheDocument();
    expect(within(mobileNav).getByText("Notifikasi (3)")).toBeInTheDocument();
  });

  it("keeps the Handbook out of the mobile tabs", () => {
    renderShell(["project:view"]);
    expect(
      within(screen.getByRole("navigation", { name: "Navigasi mobile" })).queryByText("Handbook")
    ).not.toBeInTheDocument();
  });

  it("logs out", () => {
    renderShell(null);
    fireEvent.click(screen.getByRole("button", { name: "Keluar" }));
    expect(logout).toHaveBeenCalled();
  });

  it("persists the sidebar's open state", () => {
    renderShell(null);
    fireEvent.click(screen.getByRole("button", { name: "Ciutkan sidebar" }));
    expect(document.cookie).toContain("sidebar_state=false");
  });
});
