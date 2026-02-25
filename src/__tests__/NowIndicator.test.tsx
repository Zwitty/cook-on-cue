import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { NowIndicator } from "@/components/timeline/NowIndicator";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("NowIndicator", () => {
  it("renders nothing when current time is before the plan window", () => {
    const planStart = new Date(Date.now() + 60_000);  // starts in the future
    const planEnd = new Date(Date.now() + 120_000);
    const { container } = render(<NowIndicator planStart={planStart} planEnd={planEnd} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders nothing when current time is after the plan window", () => {
    const planStart = new Date(Date.now() - 120_000);
    const planEnd = new Date(Date.now() - 60_000);  // ended in the past
    const { container } = render(<NowIndicator planStart={planStart} planEnd={planEnd} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders the indicator when current time is within the plan window", () => {
    const planStart = new Date(Date.now() - 30_000);  // started 30s ago
    const planEnd = new Date(Date.now() + 30_000);    // ends in 30s
    const { container } = render(<NowIndicator planStart={planStart} planEnd={planEnd} />);
    expect(container.firstChild).not.toBeNull();
  });

  it("renders the 'NOW' text label when within window", () => {
    const planStart = new Date(Date.now() - 30_000);
    const planEnd = new Date(Date.now() + 30_000);
    render(<NowIndicator planStart={planStart} planEnd={planEnd} />);
    expect(screen.getByText("NOW")).toBeInTheDocument();
  });

  it("positions the indicator at 50% when exactly midway through the plan", () => {
    const planStart = new Date(Date.now() - 60_000);
    const planEnd = new Date(Date.now() + 60_000);
    const { container } = render(<NowIndicator planStart={planStart} planEnd={planEnd} />);
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.style.top).toBe("50%");
  });

  it("updates position after 30 seconds", () => {
    const planStart = new Date(Date.now() - 15_000);
    const planEnd = new Date(Date.now() + 45_000);
    const { container } = render(<NowIndicator planStart={planStart} planEnd={planEnd} />);
    const before = (container.firstChild as HTMLElement).style.top;
    // 25% before
    expect(before).toBe("25%");

    act(() => { vi.advanceTimersByTime(30_000); });
    const after = (container.firstChild as HTMLElement).style.top;
    // 45s elapsed of 60s = 75%
    expect(after).toBe("75%");
  });

  it("clears the interval on unmount", () => {
    const clearSpy = vi.spyOn(globalThis, "clearInterval");
    const planStart = new Date(Date.now() - 30_000);
    const planEnd = new Date(Date.now() + 30_000);
    const { unmount } = render(<NowIndicator planStart={planStart} planEnd={planEnd} />);
    unmount();
    expect(clearSpy).toHaveBeenCalled();
  });
});
