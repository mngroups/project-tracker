import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ServiceWorkerRegister } from "../service-worker-register";

const register = vi.fn();

describe("ServiceWorkerRegister", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    register.mockReset();
  });

  function withServiceWorker() {
    vi.stubGlobal("navigator", { ...navigator, serviceWorker: { register } });
  }

  it("registers /sw.js for the whole app in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    withServiceWorker();
    register.mockResolvedValue({});
    render(<ServiceWorkerRegister />);
    expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/" });
  });

  it("swallows a failed registration", async () => {
    vi.stubEnv("NODE_ENV", "production");
    withServiceWorker();
    register.mockRejectedValue(new Error("blocked"));
    render(<ServiceWorkerRegister />);
    await Promise.resolve();
    expect(register).toHaveBeenCalled();
  });

  it("does nothing in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    withServiceWorker();
    render(<ServiceWorkerRegister />);
    expect(register).not.toHaveBeenCalled();
  });
});
