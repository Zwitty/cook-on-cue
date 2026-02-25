import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useStepAlarms } from "@/hooks/useStepAlarms";
import type { ScheduledStep } from "@/lib/types";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const BASE_TIME = new Date("2026-02-24T18:00:00.000Z").getTime();

function makeStep(overrides: Partial<ScheduledStep> & { startTime: Date }): ScheduledStep {
  return {
    id: "step-1",
    dishId: "dish-1",
    dishName: "Pasta",
    dishColor: "orange",
    description: "Boil water",
    durationMinutes: 10,
    estimated: false,
    startMinutesBeforeDinner: 30,
    endTime: new Date(overrides.startTime.getTime() + 10 * 60_000),
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Notification mock
// ---------------------------------------------------------------------------

let NotificationSpy: ReturnType<typeof vi.fn>;

function setupNotificationMock(permission: NotificationPermission = "granted") {
  NotificationSpy = vi.fn();
  NotificationSpy.permission = permission;
  NotificationSpy.requestPermission = vi.fn().mockResolvedValue(permission);
  vi.stubGlobal("Notification", NotificationSpy);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("useStepAlarms", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: BASE_TIME });
    setupNotificationMock("granted");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  // -------------------------------------------------------------------------
  // Initial state
  // -------------------------------------------------------------------------

  it("starts disabled with 0 armed alarms", () => {
    const steps = [makeStep({ startTime: new Date(BASE_TIME + 5 * 60_000) })];
    const { result } = renderHook(() => useStepAlarms(steps));

    expect(result.current.enabled).toBe(false);
    expect(result.current.armedCount).toBe(0);
  });

  it("reflects the current Notification permission on mount", () => {
    setupNotificationMock("granted");
    const { result } = renderHook(() => useStepAlarms([]));
    expect(result.current.permission).toBe("granted");
  });

  it("reports 'unsupported' when Notification is not in window", () => {
    vi.stubGlobal("Notification", undefined);
    const { result } = renderHook(() => useStepAlarms([]));
    expect(result.current.permission).toBe("unsupported");
  });

  // -------------------------------------------------------------------------
  // enable()
  // -------------------------------------------------------------------------

  it("requests permission when permission is 'default'", async () => {
    setupNotificationMock("default");
    // requestPermission resolves to granted
    NotificationSpy.requestPermission = vi.fn().mockResolvedValue("granted");
    const steps = [makeStep({ startTime: new Date(BASE_TIME + 5 * 60_000) })];
    const { result } = renderHook(() => useStepAlarms(steps));

    await act(async () => {
      await result.current.enable();
    });

    expect(NotificationSpy.requestPermission).toHaveBeenCalledOnce();
    expect(result.current.enabled).toBe(true);
  });

  it("does not request permission again when already granted", async () => {
    setupNotificationMock("granted");
    const { result } = renderHook(() => useStepAlarms([]));

    await act(async () => {
      await result.current.enable();
    });

    expect(NotificationSpy.requestPermission).not.toHaveBeenCalled();
    expect(result.current.enabled).toBe(true);
  });

  it("does not enable when permission is denied", async () => {
    setupNotificationMock("denied");
    const { result } = renderHook(() => useStepAlarms([]));

    await act(async () => {
      await result.current.enable();
    });

    expect(result.current.enabled).toBe(false);
    expect(result.current.permission).toBe("denied");
  });

  it("is a no-op when called again while already enabled", async () => {
    setupNotificationMock("granted");
    const steps = [makeStep({ startTime: new Date(BASE_TIME + 5 * 60_000) })];
    const { result } = renderHook(() => useStepAlarms(steps));

    await act(async () => { await result.current.enable(); });
    const countAfterFirst = result.current.armedCount;

    await act(async () => { await result.current.enable(); });

    expect(result.current.armedCount).toBe(countAfterFirst);
    expect(NotificationSpy.requestPermission).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Alarm arming
  // -------------------------------------------------------------------------

  it("arms a timer for each future step when enabled", async () => {
    const steps = [
      makeStep({ id: "a", startTime: new Date(BASE_TIME + 5 * 60_000) }),
      makeStep({ id: "b", startTime: new Date(BASE_TIME + 10 * 60_000) }),
    ];
    const { result } = renderHook(() => useStepAlarms(steps));

    await act(async () => { await result.current.enable(); });

    expect(result.current.armedCount).toBe(2);
  });

  it("skips past steps when arming", async () => {
    const steps = [
      makeStep({ id: "past", startTime: new Date(BASE_TIME - 5 * 60_000) }),
      makeStep({ id: "future", startTime: new Date(BASE_TIME + 5 * 60_000) }),
    ];
    const { result } = renderHook(() => useStepAlarms(steps));

    await act(async () => { await result.current.enable(); });

    expect(result.current.armedCount).toBe(1);
  });

  it("arms 0 alarms when all steps are in the past", async () => {
    const steps = [
      makeStep({ id: "a", startTime: new Date(BASE_TIME - 20 * 60_000) }),
      makeStep({ id: "b", startTime: new Date(BASE_TIME - 5 * 60_000) }),
    ];
    const { result } = renderHook(() => useStepAlarms(steps));

    await act(async () => { await result.current.enable(); });

    expect(result.current.armedCount).toBe(0);
  });

  it("fires a Notification when a timer elapses", async () => {
    const steps = [makeStep({ startTime: new Date(BASE_TIME + 5 * 60_000) })];
    const { result } = renderHook(() => useStepAlarms(steps));

    await act(async () => { await result.current.enable(); });

    expect(NotificationSpy).not.toHaveBeenCalled();

    // Advance fake clock past the step's start time
    await act(async () => { vi.advanceTimersByTime(5 * 60_000 + 1); });

    expect(NotificationSpy).toHaveBeenCalledOnce();
  });

  it("passes the correct title and body to Notification", async () => {
    const step = makeStep({
      description: "Stir the risotto",
      dishName: "Risotto",
      durationMinutes: 20,
      startTime: new Date(BASE_TIME + 3 * 60_000),
    });
    const { result } = renderHook(() => useStepAlarms([step]));

    await act(async () => { await result.current.enable(); });
    await act(async () => { vi.advanceTimersByTime(3 * 60_000 + 1); });

    expect(NotificationSpy).toHaveBeenCalledWith(
      expect.stringContaining("Stir the risotto"),
      expect.objectContaining({ body: expect.stringContaining("Risotto") })
    );
  });

  it("fires one Notification per step", async () => {
    const steps = [
      makeStep({ id: "a", description: "Step A", startTime: new Date(BASE_TIME + 1 * 60_000) }),
      makeStep({ id: "b", description: "Step B", startTime: new Date(BASE_TIME + 2 * 60_000) }),
      makeStep({ id: "c", description: "Step C", startTime: new Date(BASE_TIME + 3 * 60_000) }),
    ];
    const { result } = renderHook(() => useStepAlarms(steps));

    await act(async () => { await result.current.enable(); });
    await act(async () => { vi.advanceTimersByTime(3 * 60_000 + 1); });

    expect(NotificationSpy).toHaveBeenCalledTimes(3);
  });

  // -------------------------------------------------------------------------
  // disable()
  // -------------------------------------------------------------------------

  it("clears armed timers and resets armedCount when disable() is called", async () => {
    const steps = [makeStep({ startTime: new Date(BASE_TIME + 5 * 60_000) })];
    const { result } = renderHook(() => useStepAlarms(steps));

    await act(async () => { await result.current.enable(); });
    expect(result.current.armedCount).toBe(1);

    act(() => { result.current.disable(); });

    expect(result.current.enabled).toBe(false);
    expect(result.current.armedCount).toBe(0);
  });

  it("does not fire Notification for a step after disable() is called", async () => {
    const steps = [makeStep({ startTime: new Date(BASE_TIME + 5 * 60_000) })];
    const { result } = renderHook(() => useStepAlarms(steps));

    await act(async () => { await result.current.enable(); });
    act(() => { result.current.disable(); });

    await act(async () => { vi.advanceTimersByTime(5 * 60_000 + 1); });

    expect(NotificationSpy).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Re-arming
  // -------------------------------------------------------------------------

  it("re-arms timers when steps change while enabled", async () => {
    const initialSteps = [makeStep({ id: "a", startTime: new Date(BASE_TIME + 5 * 60_000) })];
    const { result, rerender } = renderHook(
      ({ steps }) => useStepAlarms(steps),
      { initialProps: { steps: initialSteps } }
    );

    await act(async () => { await result.current.enable(); });
    expect(result.current.armedCount).toBe(1);

    const newSteps = [
      makeStep({ id: "a", startTime: new Date(BASE_TIME + 5 * 60_000) }),
      makeStep({ id: "b", startTime: new Date(BASE_TIME + 10 * 60_000) }),
    ];

    act(() => { rerender({ steps: newSteps }); });

    expect(result.current.armedCount).toBe(2);
  });

  // -------------------------------------------------------------------------
  // Cleanup on unmount
  // -------------------------------------------------------------------------

  it("clears all timers when the hook unmounts", async () => {
    const steps = [makeStep({ startTime: new Date(BASE_TIME + 5 * 60_000) })];
    const { result, unmount } = renderHook(() => useStepAlarms(steps));

    await act(async () => { await result.current.enable(); });

    unmount();

    // Firing timers after unmount should not call Notification
    await act(async () => { vi.advanceTimersByTime(5 * 60_000 + 1); });

    expect(NotificationSpy).not.toHaveBeenCalled();
  });
});
