import { describe, it, expect, beforeEach } from "vitest";
import {
  savePlan,
  loadPlan,
  clearPlan,
  loadSavedPlans,
  saveSavedPlans,
  upsertSavedPlan,
  deleteSavedPlan,
  loadCheckedSteps,
  saveCheckedSteps,
  type SavedPlan,
} from "@/lib/storage";
import type { DinnerPlan } from "@/lib/types";
import { EMPTY_PLAN } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const PLAN_A: DinnerPlan = {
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
      ],
    },
  ],
};

const PLAN_B: DinnerPlan = { dinnerTime: "20:30", dishes: [] };

function makeSavedPlan(overrides: Partial<SavedPlan> = {}): SavedPlan {
  return {
    id: "sp-1",
    name: "My Plan",
    savedAt: 1_700_000_000_000,
    plan: PLAN_A,
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
});

// ---------------------------------------------------------------------------
// savePlan / loadPlan / clearPlan
// ---------------------------------------------------------------------------

describe("savePlan + loadPlan", () => {
  it("returns null when nothing has been saved", () => {
    expect(loadPlan()).toBeNull();
  });

  it("round-trips a plan through localStorage", () => {
    savePlan(PLAN_A);
    expect(loadPlan()).toEqual(PLAN_A);
  });

  it("overwrites the previously saved plan", () => {
    savePlan(PLAN_A);
    savePlan(PLAN_B);
    expect(loadPlan()).toEqual(PLAN_B);
  });

  it("returns null when stored JSON is corrupted", () => {
    localStorage.setItem("dinner-plan", "{ invalid json }");
    expect(loadPlan()).toBeNull();
  });
});

describe("clearPlan", () => {
  it("removes the saved plan so loadPlan returns null", () => {
    savePlan(PLAN_A);
    clearPlan();
    expect(loadPlan()).toBeNull();
  });

  it("is a no-op when nothing was saved", () => {
    expect(() => clearPlan()).not.toThrow();
    expect(loadPlan()).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// loadSavedPlans / saveSavedPlans
// ---------------------------------------------------------------------------

describe("loadSavedPlans + saveSavedPlans", () => {
  it("returns an empty array when nothing stored", () => {
    expect(loadSavedPlans()).toEqual([]);
  });

  it("round-trips a plans array", () => {
    const entries = [makeSavedPlan({ id: "a" }), makeSavedPlan({ id: "b" })];
    saveSavedPlans(entries);
    expect(loadSavedPlans()).toEqual(entries);
  });

  it("returns empty array when stored JSON is corrupted", () => {
    localStorage.setItem("dinner-plans-v2", "not-json");
    expect(loadSavedPlans()).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// upsertSavedPlan
// ---------------------------------------------------------------------------

describe("upsertSavedPlan", () => {
  it("inserts a new plan when the id does not exist", () => {
    upsertSavedPlan(makeSavedPlan({ id: "new" }));
    const plans = loadSavedPlans();
    expect(plans).toHaveLength(1);
    expect(plans[0].id).toBe("new");
  });

  it("prepends new plan (most-recent first)", () => {
    upsertSavedPlan(makeSavedPlan({ id: "old" }));
    upsertSavedPlan(makeSavedPlan({ id: "newer" }));
    const plans = loadSavedPlans();
    // newer was inserted last, so it's at index 0
    expect(plans[0].id).toBe("newer");
    expect(plans[1].id).toBe("old");
  });

  it("updates an existing plan in place", () => {
    upsertSavedPlan(makeSavedPlan({ id: "sp-1", name: "Original" }));
    upsertSavedPlan(makeSavedPlan({ id: "sp-1", name: "Updated" }));
    const plans = loadSavedPlans();
    expect(plans).toHaveLength(1);
    expect(plans[0].name).toBe("Updated");
  });
});

// ---------------------------------------------------------------------------
// deleteSavedPlan
// ---------------------------------------------------------------------------

describe("deleteSavedPlan", () => {
  it("removes the plan with the given id", () => {
    saveSavedPlans([makeSavedPlan({ id: "del" }), makeSavedPlan({ id: "keep" })]);
    deleteSavedPlan("del");
    const plans = loadSavedPlans();
    expect(plans).toHaveLength(1);
    expect(plans[0].id).toBe("keep");
  });

  it("is a no-op when id does not exist", () => {
    saveSavedPlans([makeSavedPlan({ id: "a" })]);
    deleteSavedPlan("nonexistent");
    expect(loadSavedPlans()).toHaveLength(1);
  });

  it("leaves an empty array when the only plan is deleted", () => {
    saveSavedPlans([makeSavedPlan({ id: "only" })]);
    deleteSavedPlan("only");
    expect(loadSavedPlans()).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// loadCheckedSteps / saveCheckedSteps
// ---------------------------------------------------------------------------

describe("loadCheckedSteps + saveCheckedSteps", () => {
  it("returns an empty Set when nothing stored", () => {
    const result = loadCheckedSteps();
    expect(result).toBeInstanceOf(Set);
    expect(result.size).toBe(0);
  });

  it("round-trips a set of ids", () => {
    const ids = new Set(["step-1", "step-2", "step-3"]);
    saveCheckedSteps(ids);
    const loaded = loadCheckedSteps();
    expect(loaded).toEqual(ids);
  });

  it("returns empty Set when stored JSON is corrupted", () => {
    localStorage.setItem("dinner-checked-steps", "!not-json!");
    expect(loadCheckedSteps().size).toBe(0);
  });

  it("overwrites existing checked steps on save", () => {
    saveCheckedSteps(new Set(["a", "b"]));
    saveCheckedSteps(new Set(["c"]));
    expect(loadCheckedSteps()).toEqual(new Set(["c"]));
  });
});

// ---------------------------------------------------------------------------
// EMPTY_PLAN re-export
// ---------------------------------------------------------------------------

describe("EMPTY_PLAN", () => {
  it("has an empty dinnerTime string", () => {
    expect(EMPTY_PLAN.dinnerTime).toBe("");
  });

  it("has an empty dishes array", () => {
    expect(EMPTY_PLAN.dishes).toEqual([]);
  });
});
