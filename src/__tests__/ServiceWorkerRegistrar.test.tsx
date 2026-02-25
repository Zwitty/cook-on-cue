import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render } from "@testing-library/react";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";

describe("ServiceWorkerRegistrar", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders null (no DOM output)", () => {
    const { container } = render(<ServiceWorkerRegistrar />);
    expect(container.firstChild).toBeNull();
  });

  it("registers the service worker when serviceWorker is supported", async () => {
    const registerMock = vi.fn().mockResolvedValue({});
    vi.stubGlobal("navigator", {
      ...navigator,
      serviceWorker: { register: registerMock },
    });
    render(<ServiceWorkerRegistrar />);
    // Let microtasks flush
    await new Promise((r) => setTimeout(r, 0));
    expect(registerMock).toHaveBeenCalledWith("/sw.js");
  });

  it("does not throw when serviceWorker is unsupported", () => {
    // Remove serviceWorker from navigator
    const navWithoutSW = { ...navigator };
    delete (navWithoutSW as Record<string, unknown>).serviceWorker;
    vi.stubGlobal("navigator", navWithoutSW);
    expect(() => render(<ServiceWorkerRegistrar />)).not.toThrow();
  });

  it("silently swallows registration errors", async () => {
    const registerMock = vi.fn().mockRejectedValue(new Error("SW registration failed"));
    vi.stubGlobal("navigator", {
      ...navigator,
      serviceWorker: { register: registerMock },
    });
    render(<ServiceWorkerRegistrar />);
    // Should not throw even after the rejection
    await new Promise((r) => setTimeout(r, 10));
    // No assertion needed — test passes if no unhandled rejection
  });
});
