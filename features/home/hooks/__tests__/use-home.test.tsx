import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TestWrapper } from "@/test-utils/test-wrapper";

const actions = { getHomeAction: vi.fn() };
vi.mock("../../actions/home.actions", () => actions);

const { HOME_KEY, useHome } = await import("../use-home");

describe("useHome", () => {
  it("fetches home", async () => {
    actions.getHomeAction.mockResolvedValue({ awaiting: [] });
    const { result } = renderHook(() => useHome(), { wrapper: TestWrapper });
    await waitFor(() => expect(result.current.data).toEqual({ awaiting: [] }));
    expect(HOME_KEY).toEqual(["home"]);
  });
});
