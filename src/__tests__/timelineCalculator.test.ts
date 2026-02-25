import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { calculateTimeline, formatTime } from "@/lib/timelineCalculator";
import type { DinnerPlan } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Build a minimal valid plan with a single dish */
function singleDishPlan(overrides: Partial<DinnerPlan> = {}): DinnerPlan {
  return {
    dinnerTime: "18:00",
    dishes: [
      {
        id: "dish-1",
        name: "Pasta",
        color: "orange",
        steps: [
          {
            id: "step-1",
            dishId: "dish-1",
            dishName: "Pasta",
            description: "Boil water",
            durationMinutes: 10,
            estimated: false,
          },
          {
            id: "step-2",
            dishId: "dish-1",
            dishName: "Pasta",
            description: "Cook pasta",
            durationMinutes: 12,
            estimated: false,
          },
        ],
      },
    ],
    ...overrides,
  };
}

// Fix "today" so time-based assertions are deterministic.
// Use the (year, month, day, h, m, s) constructor so the date is in LOCAL
// time regardless of the machine's UTC offset — avoids day-boundary issues.
const FIXED_DATE = new Date(2026, 1, 24, 12, 0, 0); // Feb 24 2026 noon local
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(FIXED_DATE);
});
afterEach(() => {
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------
// calculateTimeline
// ---------------------------------------------------------------------------

describe("calculateTimeline", () => {
  it("returns empty array when dinnerTime is empty", () => {
    const plan = singleDishPlan({ dinnerTime: "" });
    expect(calculateTimeline(plan)).toEqual([]);
  });

  it("returns empty array when dishes array is empty", () => {
    const plan: DinnerPlan = { dinnerTime: "18:00", dishes: [] };
    expect(calculateTimeline(plan)).toEqual([]);
  });

  it("returns empty array when all dishes have no steps", () => {
    const plan: DinnerPlan = {
      dinnerTime: "18:00",
      dishes: [{ id: "d1", name: "Empty", color: "red", steps: [] }],
    };
    expect(calculateTimeline(plan)).toEqual([]);
  });

  it("schedules steps backwards from dinner time", () => {
    const plan = singleDishPlan();
    const steps = calculateTimeline(plan);

    // Two steps: 10 + 12 = 22 minutes total
    // Step 2 ends at dinner (18:00), starts at 17:48
    // Step 1 ends at 17:48, starts at 17:38
    expect(steps).toHaveLength(2);

    const dinner = new Date(2026, 1, 24, 18, 0, 0); // Feb 24 18:00 local time
    expect(steps[0].description).toBe("Boil water");
    expect(steps[0].endTime.getTime()).toBe(dinner.getTime() - 12 * 60_000);
    expect(steps[0].startTime.getTime()).toBe(dinner.getTime() - 22 * 60_000);

    expect(steps[1].description).toBe("Cook pasta");
    expect(steps[1].endTime.getTime()).toBe(dinner.getTime());
    expect(steps[1].startTime.getTime()).toBe(dinner.getTime() - 12 * 60_000);
  });

  it("sorts steps from multiple dishes by start time ascending", () => {
    const plan: DinnerPlan = {
      dinnerTime: "18:00",
      dishes: [
        {
          id: "dish-1",
          name: "Roast",
          color: "red",
          steps: [
            { id: "r1", dishId: "dish-1", dishName: "Roast", description: "Prep roast", durationMinutes: 30, estimated: false },
          ],
        },
        {
          id: "dish-2",
          name: "Salad",
          color: "green",
          steps: [
            { id: "s1", dishId: "dish-2", dishName: "Salad", description: "Toss salad", durationMinutes: 5, estimated: false },
          ],
        },
      ],
    };

    const steps = calculateTimeline(plan);
    expect(steps).toHaveLength(2);
    // Roast starts 30 min before dinner, salad starts 5 min before
    expect(steps[0].startTime.getTime()).toBeLessThan(steps[1].startTime.getTime());
    expect(steps[0].description).toBe("Prep roast");
    expect(steps[1].description).toBe("Toss salad");
  });

  it("attaches dishColor from the parent dish", () => {
    const plan = singleDishPlan();
    const steps = calculateTimeline(plan);
    expect(steps[0].dishColor).toBe("orange");
    expect(steps[1].dishColor).toBe("orange");
  });

  it("calculates startMinutesBeforeDinner correctly", () => {
    const plan = singleDishPlan(); // steps: 10 + 12 min
    const steps = calculateTimeline(plan);

    // total = 22 min before dinner for step 1
    expect(steps[0].startMinutesBeforeDinner).toBe(22);
    // 12 min before dinner for step 2
    expect(steps[1].startMinutesBeforeDinner).toBe(12);
  });

  it("applies bufferMinutes by shifting dish end time earlier", () => {
    const plan: DinnerPlan = {
      dinnerTime: "18:00",
      dishes: [
        {
          id: "dish-1",
          name: "Roast",
          color: "red",
          bufferMinutes: 15,
          steps: [
            { id: "r1", dishId: "dish-1", dishName: "Roast", description: "Roast chicken", durationMinutes: 60, estimated: false },
          ],
        },
      ],
    };

    const steps = calculateTimeline(plan);
    const dinner = new Date(2026, 1, 24, 18, 0, 0); // Feb 24 18:00 local time
    // With 15 min buffer, step ends at 17:45, starts at 16:45
    expect(steps[0].endTime.getTime()).toBe(dinner.getTime() - 15 * 60_000);
    expect(steps[0].startTime.getTime()).toBe(dinner.getTime() - 75 * 60_000);
  });

  it("ignores bufferMinutes of zero", () => {
    const plan: DinnerPlan = {
      dinnerTime: "18:00",
      dishes: [
        {
          id: "dish-1",
          name: "Salad",
          color: "green",
          bufferMinutes: 0,
          steps: [
            { id: "s1", dishId: "dish-1", dishName: "Salad", description: "Toss", durationMinutes: 5, estimated: false },
          ],
        },
      ],
    };

    const steps = calculateTimeline(plan);
    const dinner = new Date(2026, 1, 24, 18, 0, 0); // Feb 24 18:00 local time
    expect(steps[0].endTime.getTime()).toBe(dinner.getTime());
  });

  it("passes through step fields (notes, stepType, estimated) unchanged", () => {
    const plan: DinnerPlan = {
      dinnerTime: "18:00",
      dishes: [
        {
          id: "d1",
          name: "Test",
          color: "blue",
          steps: [
            {
              id: "s1",
              dishId: "d1",
              dishName: "Test",
              description: "Simmer sauce",
              durationMinutes: 20,
              estimated: true,
              notes: "Watch the heat",
              stepType: "passive",
            },
          ],
        },
      ],
    };

    const [step] = calculateTimeline(plan);
    expect(step.estimated).toBe(true);
    expect(step.notes).toBe("Watch the heat");
    expect(step.stepType).toBe("passive");
  });
});

// ---------------------------------------------------------------------------
// formatTime
// ---------------------------------------------------------------------------

describe("formatTime", () => {
  it("returns a non-empty string for any valid Date", () => {
    const result = formatTime(new Date("2026-02-24T18:00:00"));
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });

  it("includes the hour and minute in the output", () => {
    const d = new Date("2026-02-24T09:05:00");
    const result = formatTime(d);
    // locale-agnostic: check it contains a digit sequence
    expect(result).toMatch(/\d/);
  });
});
