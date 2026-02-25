import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCountdown } from "@/hooks/useCountdown";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useCountdown", () => {
  it("returns expired=true when target is null", () => {
    const { result } = renderHook(() => useCountdown(null));
    expect(result.current.expired).toBe(true);
    expect(result.current.totalSeconds).toBe(0);
  });

  it("returns expired=true when target is in the past", () => {
    const past = new Date(Date.now() - 60_000);
    const { result } = renderHook(() => useCountdown(past));
    expect(result.current.expired).toBe(true);
    expect(result.current.totalSeconds).toBe(0);
  });

  it("returns correct totalSeconds for a future target", () => {
    const target = new Date(Date.now() + 90_000); // 90 seconds ahead
    const { result } = renderHook(() => useCountdown(target));
    expect(result.current.totalSeconds).toBe(90);
    expect(result.current.minutes).toBe(1);
    expect(result.current.seconds).toBe(30);
    expect(result.current.expired).toBe(false);
  });

  it("decrements every second via the interval", () => {
    const target = new Date(Date.now() + 3_000);
    const { result } = renderHook(() => useCountdown(target));
    expect(result.current.totalSeconds).toBe(3);

    act(() => { vi.advanceTimersByTime(1000); });
    expect(result.current.totalSeconds).toBe(2);

    act(() => { vi.advanceTimersByTime(1000); });
    expect(result.current.totalSeconds).toBe(1);
  });

  it("becomes expired once countdown reaches 0", () => {
    const target = new Date(Date.now() + 1_000);
    const { result } = renderHook(() => useCountdown(target));
    act(() => { vi.advanceTimersByTime(1000); });
    expect(result.current.expired).toBe(true);
  });

  it("clears the interval on unmount", () => {
    const clearSpy = vi.spyOn(globalThis, "clearInterval");
    const target = new Date(Date.now() + 10_000);
    const { unmount } = renderHook(() => useCountdown(target));
    unmount();
    expect(clearSpy).toHaveBeenCalled();
  });
});
