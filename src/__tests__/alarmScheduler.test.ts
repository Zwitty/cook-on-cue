import { describe, it, expect } from "vitest";
import { getStepsToArm, buildNotificationTitle, buildNotificationBody } from "@/lib/alarmScheduler";
import type { ScheduledStep } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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

const NOW = new Date("2026-02-24T18:00:00.000Z").getTime();

// ---------------------------------------------------------------------------
// getStepsToArm
// ---------------------------------------------------------------------------

describe("getStepsToArm", () => {
  it("returns an empty array when no steps are provided", () => {
    expect(getStepsToArm([], NOW)).toEqual([]);
  });

  it("excludes steps whose startTime is in the past", () => {
    const past = makeStep({ startTime: new Date(NOW - 5 * 60_000) }); // 5 min ago
    expect(getStepsToArm([past], NOW)).toEqual([]);
  });

  it("excludes steps whose startTime equals now exactly", () => {
    const exact = makeStep({ startTime: new Date(NOW) });
    expect(getStepsToArm([exact], NOW)).toEqual([]);
  });

  it("includes steps whose startTime is in the future", () => {
    const future = makeStep({ startTime: new Date(NOW + 10 * 60_000) }); // 10 min from now
    const result = getStepsToArm([future], NOW);
    expect(result).toHaveLength(1);
    expect(result[0].step).toEqual(future);
  });

  it("calculates delayMs correctly", () => {
    const future = makeStep({ startTime: new Date(NOW + 15 * 60_000) }); // 15 min
    const result = getStepsToArm([future], NOW);
    expect(result[0].delayMs).toBe(15 * 60_000);
  });

  it("filters mixed past and future steps, returning only future ones", () => {
    const past1 = makeStep({ id: "a", startTime: new Date(NOW - 20 * 60_000) });
    const future1 = makeStep({ id: "b", startTime: new Date(NOW + 5 * 60_000) });
    const past2 = makeStep({ id: "c", startTime: new Date(NOW - 1000) });
    const future2 = makeStep({ id: "d", startTime: new Date(NOW + 30 * 60_000) });

    const result = getStepsToArm([past1, future1, past2, future2], NOW);
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.step.id)).toEqual(["b", "d"]);
  });

  it("returns all steps when every step is in the future", () => {
    const steps = [
      makeStep({ id: "a", startTime: new Date(NOW + 1 * 60_000) }),
      makeStep({ id: "b", startTime: new Date(NOW + 2 * 60_000) }),
      makeStep({ id: "c", startTime: new Date(NOW + 3 * 60_000) }),
    ];
    expect(getStepsToArm(steps, NOW)).toHaveLength(3);
  });

  it("preserves the original step data in the result", () => {
    const step = makeStep({
      id: "special",
      dishName: "Risotto",
      description: "Stir constantly",
      durationMinutes: 25,
      startTime: new Date(NOW + 10 * 60_000),
    });
    const result = getStepsToArm([step], NOW);
    expect(result[0].step.id).toBe("special");
    expect(result[0].step.dishName).toBe("Risotto");
    expect(result[0].step.description).toBe("Stir constantly");
    expect(result[0].step.durationMinutes).toBe(25);
  });
});

// ---------------------------------------------------------------------------
// buildNotificationTitle
// ---------------------------------------------------------------------------

describe("buildNotificationTitle", () => {
  it("includes the step description in the title", () => {
    const step = makeStep({ description: "Chop the onions", startTime: new Date(NOW + 1000) });
    expect(buildNotificationTitle(step)).toContain("Chop the onions");
  });

  it("starts with 'Start now'", () => {
    const step = makeStep({ description: "Anything", startTime: new Date(NOW + 1000) });
    expect(buildNotificationTitle(step)).toMatch(/^Start now/);
  });
});

// ---------------------------------------------------------------------------
// buildNotificationBody
// ---------------------------------------------------------------------------

describe("buildNotificationBody", () => {
  it("includes the dish name", () => {
    const step = makeStep({ dishName: "Risotto", startTime: new Date(NOW + 1000) });
    expect(buildNotificationBody(step)).toContain("Risotto");
  });

  it("includes the duration in minutes", () => {
    const step = makeStep({ durationMinutes: 25, startTime: new Date(NOW + 1000) });
    expect(buildNotificationBody(step)).toContain("25");
    expect(buildNotificationBody(step)).toContain("min");
  });
});
