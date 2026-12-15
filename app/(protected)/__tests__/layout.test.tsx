import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieGet = vi.fn();
const headersGet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: cookieGet })),
  headers: vi.fn(async () => ({ get: headersGet })),
}));
const server = {
  canAccessRoute: vi.fn(),
  getPermissions: vi.fn(),
  resolveLandingRoute: vi.fn(),
  getActiveOrg: vi.fn(),
  getViewerId: vi.fn(),
};
vi.mock("@/lib/permissions/server", () => server);
const getPageTheme = vi.fn();
vi.mock("@/lib/org-theme", () => ({ getPageTheme }));
vi.mock("@/features/auth/components/protected-page", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/features/app-shell/components/app-shell", () => ({
  AppShell: ({
    children,
    userName,
    org,
    orgCount,
    roleLabel,
  }: {
    children: React.ReactNode;
    userName: string;
    org: { name: string } | null;
    orgCount: number;
    roleLabel?: string;
  }) => (
    <div
      data-testid="app-shell"
      data-user-name={userName}
      data-org={org?.name ?? ""}
      data-org-count={orgCount}
      data-role={roleLabel ?? ""}
    >
      {children}
    </div>
  ),
}));

const { default: ProtectedLayout, generateViewport } = await import("../layout");

describe("protected layout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPageTheme.mockResolvedValue({ dark: false, heroColor: null, tokens: {} });
    server.getPermissions.mockResolvedValue(["project:view"]);
    server.resolveLandingRoute.mockResolvedValue("/projects");
    server.getViewerId.mockResolvedValue("u1");
    server.getActiveOrg.mockResolvedValue({ org: { id: "o1", name: "PT A" }, orgCount: 2 });
  });

  it("colours the browser bar like the organization, the app's teal by default", async () => {
    expect(await generateViewport()).toEqual({ themeColor: "#0097b2" });
    getPageTheme.mockResolvedValue({ dark: true, heroColor: "#e11d48", tokens: {} });
    expect(await generateViewport()).toEqual({ themeColor: "#e11d48" });
  });

  it("applies the theme after a navigation without a full load", async () => {
    headersGet.mockReturnValue(null);
    getPageTheme.mockResolvedValue({
      dark: true,
      heroColor: "#e11d48",
      tokens: { "--primary": "#e11d48" },
    });
    const view = render(await ProtectedLayout({ children: <p>page</p> }));
    expect(document.documentElement).toHaveClass("dark");
    expect(document.documentElement.style.getPropertyValue("--primary")).toBe("#e11d48");
    view.unmount();
    expect(document.documentElement).not.toHaveClass("dark");
    expect(document.documentElement.style.getPropertyValue("--primary")).toBe("");
  });

  it("hands the active org to the shell", async () => {
    headersGet.mockReturnValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    const shell = screen.getByTestId("app-shell");
    expect(shell).toHaveAttribute("data-org", "PT A");
    expect(shell).toHaveAttribute("data-org-count", "2");
  });

  it("hands the role label to the shell, none when permissions are unknown", async () => {
    headersGet.mockReturnValue(null);
    server.getPermissions.mockResolvedValue(["project:manage"]);
    const first = render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByTestId("app-shell")).toHaveAttribute("data-role", "Project Manager");
    first.unmount();
    server.getPermissions.mockResolvedValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByTestId("app-shell")).toHaveAttribute("data-role", "");
  });

  it("renders an allowed page", async () => {
    cookieGet.mockReturnValue({ value: "false" });
    headersGet.mockReturnValue("/projects");
    server.canAccessRoute.mockResolvedValue(true);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("page")).toBeInTheDocument();
  });

  it("skips the gate when the pathname is unknown", async () => {
    headersGet.mockReturnValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(server.canAccessRoute).not.toHaveBeenCalled();
    expect(screen.getByText("page")).toBeInTheDocument();
  });

  it("uses a neutral display name when the username cookie is missing", async () => {
    cookieGet.mockReturnValue(undefined);
    headersGet.mockReturnValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByTestId("app-shell")).toHaveAttribute("data-user-name", "Pengguna");
  });

  it("shows the restricted page for a blocked route", async () => {
    headersGet.mockReturnValue("/projects");
    server.canAccessRoute.mockResolvedValue(false);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText("Anda tidak memiliki akses ke halaman ini.")).toBeInTheDocument();
  });

  it("offers logout when no menu is reachable at all", async () => {
    headersGet.mockReturnValue("/projects");
    server.canAccessRoute.mockResolvedValue(false);
    server.resolveLandingRoute.mockResolvedValue(null);
    render(await ProtectedLayout({ children: <p>page</p> }));
    expect(screen.getByText(/belum memiliki akses/)).toBeInTheDocument();
  });
});
