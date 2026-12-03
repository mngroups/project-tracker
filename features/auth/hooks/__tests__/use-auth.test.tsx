import { act, renderHook, waitFor } from "@testing-library/react";
import { useRouter } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TestWrapper } from "@/test-utils/test-wrapper";

const loginAction = vi.fn();
const toastError = vi.fn();
const clearAllFormDrafts = vi.fn();
vi.mock("../../actions/login-action", () => ({ loginAction }));
vi.mock("@/lib/toast", () => ({ toast: { error: toastError } }));
vi.mock("@mono/hooks/form-draft", () => ({ clearAllFormDrafts }));

const { useAuth } = await import("../use-auth");

describe("useAuth", () => {
  const router = useRouter();

  beforeEach(() => vi.clearAllMocks());

  it("goes to the landing route after login", async () => {
    loginAction.mockResolvedValue({ success: true });
    const { result } = renderHook(() => useAuth(), { wrapper: TestWrapper });
    act(() => result.current.login({ username: "budi", password: "x" }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
  });

  it("returns to the sanitized ?next= page", async () => {
    window.history.replaceState(null, "", "/login?next=%2Fexample%3Fpage%3D2");
    loginAction.mockResolvedValue({ success: true });
    const { result } = renderHook(() => useAuth(), { wrapper: TestWrapper });
    act(() => result.current.login({ username: "budi", password: "x" }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/example?page=2"));
  });

  it("toasts a failed login and stays put", async () => {
    loginAction.mockResolvedValue({ success: false, message: "Password salah" });
    const { result } = renderHook(() => useAuth(), { wrapper: TestWrapper });
    act(() => result.current.login({ username: "budi", password: "x" }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Password salah"));
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("logs out with a full-page POST to /logout/confirm and wipes drafts, once", () => {
    const submitted: HTMLFormElement[] = [];
    const submit = vi.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(function (
      this: HTMLFormElement
    ) {
      submitted.push(this);
    });
    const { result } = renderHook(() => useAuth(), { wrapper: TestWrapper });
    expect(result.current.isLoggingOut).toBe(false);
    act(() => result.current.logout());
    expect(clearAllFormDrafts).toHaveBeenCalled();
    expect(submitted).toHaveLength(1);
    expect(submitted[0]?.method).toBe("post");
    expect(new URL(submitted[0]?.action ?? "").pathname).toBe("/logout/confirm");
    expect(result.current.isLoggingOut).toBe(true);
    // A double click while the page unloads does not post twice.
    act(() => result.current.logout());
    expect(submitted).toHaveLength(1);
    expect(router.replace).not.toHaveBeenCalled();
    submit.mockRestore();
  });

  it("exposes the last refused login for inline follow-ups", async () => {
    loginAction.mockResolvedValue({
      success: false,
      message: "Password harus diganti",
      reason: "password_change_required",
    });
    const { result } = renderHook(() => useAuth(), { wrapper: TestWrapper });
    expect(result.current.loginRefusal).toBeNull();
    act(() => result.current.login({ username: "budi", password: "x" }));
    await waitFor(() =>
      expect(result.current.loginRefusal).toEqual({
        reason: "password_change_required",
        message: "Password harus diganti",
      })
    );
  });
});
