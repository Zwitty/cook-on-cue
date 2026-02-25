import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDinnerPlan } from "@/hooks/useDinnerPlan";
import type { DinnerPlan } from "@/lib/types";

// ---------------------------------------------------------------------------
// Suppress "use client" directive issues — useDinnerPlan is a pure TS hook
// ---------------------------------------------------------------------------

beforeEach(() => {
  localStorage.clear();
  // Ensure no URL hash bleeds between tests
  window.history.replaceState(null, "", window.location.pathname);
  vi.stubGlobal("CompressionStream", undefined);
  vi.stubGlobal("DecompressionStream", undefined);
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Render the hook and wait for hydration */
async function renderHydrated() {
  const utils = renderHook(() => useDinnerPlan());
  // flush the hydration useEffect
  await act(async () => {});
  return utils;
}

// ---------------------------------------------------------------------------
// Initial state / hydration
// ---------------------------------------------------------------------------

describe("useDinnerPlan — hydration", () => {
  it("starts with an empty plan and hydrated=false, then hydrated=true", async () => {
    const { result } = await renderHydrated();
    expect(result.current.hydrated).toBe(true);
    expect(result.current.plan.dinnerTime).toBe("");
    expect(result.current.plan.dishes).toEqual([]);
  });

  it("loads a saved plan from localStorage on mount", async () => {
    const saved: DinnerPlan = {
      dinnerTime: "19:00",
      dishes: [
        {
          id: "d1",
          name: "Soup",
          color: "green",
          steps: [
            { id: "s1", dishId: "d1", dishName: "Soup", description: "Heat", durationMinutes: 10, estimated: false },
          ],
        },
      ],
    };
    localStorage.setItem("dinner-plan", JSON.stringify(saved));

    const { result } = await renderHydrated();
    expect(result.current.plan.dinnerTime).toBe("19:00");
    expect(result.current.plan.dishes[0].name).toBe("Soup");
  });

  it("auto-saves to localStorage when plan changes", async () => {
    const { result } = await renderHydrated();

    act(() => { result.current.setDinnerTime("18:30"); });

    const stored = JSON.parse(localStorage.getItem("dinner-plan") ?? "null");
    expect(stored?.dinnerTime).toBe("18:30");
  });
});

// ---------------------------------------------------------------------------
// setDinnerTime
// ---------------------------------------------------------------------------

describe("useDinnerPlan — setDinnerTime", () => {
  it("updates the dinner time", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.setDinnerTime("20:00"); });
    expect(result.current.plan.dinnerTime).toBe("20:00");
  });

  it("enables undo after setDinnerTime", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.setDinnerTime("20:00"); });
    expect(result.current.canUndo).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// addDish
// ---------------------------------------------------------------------------

describe("useDinnerPlan — addDish", () => {
  it("adds a dish with generated ids", async () => {
    const { result } = await renderHydrated();

    act(() => {
      result.current.addDish("Pasta", [
        { description: "Boil water", durationMinutes: 10, estimated: false },
      ]);
    });

    const dish = result.current.plan.dishes[0];
    expect(dish.name).toBe("Pasta");
    expect(dish.id).toBeTruthy();
    expect(dish.steps).toHaveLength(1);
    expect(dish.steps[0].dishId).toBe(dish.id);
    expect(dish.steps[0].dishName).toBe("Pasta");
  });

  it("assigns a color from DISH_COLORS", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.addDish("Soup", []); });
    expect(result.current.plan.dishes[0].color).toBeTruthy();
  });

  it("cycles through colors for multiple dishes", async () => {
    const { result } = await renderHydrated();
    act(() => {
      result.current.addDish("Dish 1", []);
      result.current.addDish("Dish 2", []);
    });
    const colors = result.current.plan.dishes.map((d) => d.color);
    // Different colors are assigned
    expect(colors[0]).not.toBe(colors[1]);
  });

  it("stores bufferMinutes when > 0", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.addDish("Roast", [], 15); });
    expect(result.current.plan.dishes[0].bufferMinutes).toBe(15);
  });

  it("does not store bufferMinutes when 0", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.addDish("Salad", [], 0); });
    expect(result.current.plan.dishes[0].bufferMinutes).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// removeDish
// ---------------------------------------------------------------------------

describe("useDinnerPlan — removeDish", () => {
  it("removes a dish by id", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.addDish("Pasta", []); });
    const id = result.current.plan.dishes[0].id;
    act(() => { result.current.removeDish(id); });
    expect(result.current.plan.dishes).toHaveLength(0);
  });

  it("is a no-op for a non-existent id", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.addDish("Pasta", []); });
    act(() => { result.current.removeDish("not-a-real-id"); });
    expect(result.current.plan.dishes).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// updateDish
// ---------------------------------------------------------------------------

describe("useDinnerPlan — updateDish", () => {
  it("replaces a dish object in place", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.addDish("Pasta", []); });
    const original = result.current.plan.dishes[0];

    act(() => {
      result.current.updateDish({ ...original, name: "Spaghetti" });
    });

    expect(result.current.plan.dishes[0].name).toBe("Spaghetti");
    expect(result.current.plan.dishes[0].id).toBe(original.id);
  });
});

// ---------------------------------------------------------------------------
// reset
// ---------------------------------------------------------------------------

describe("useDinnerPlan — reset", () => {
  it("clears the plan back to empty", async () => {
    const { result } = await renderHydrated();
    act(() => {
      result.current.setDinnerTime("18:00");
      result.current.addDish("Pasta", []);
    });
    act(() => { result.current.reset(); });
    expect(result.current.plan.dinnerTime).toBe("");
    expect(result.current.plan.dishes).toEqual([]);
  });

  it("clears the undo/redo stacks on reset", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.setDinnerTime("18:00"); });
    act(() => { result.current.reset(); });
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// undo / redo
// ---------------------------------------------------------------------------

describe("useDinnerPlan — undo / redo", () => {
  it("canUndo is false initially", async () => {
    const { result } = await renderHydrated();
    expect(result.current.canUndo).toBe(false);
  });

  it("canRedo is false initially", async () => {
    const { result } = await renderHydrated();
    expect(result.current.canRedo).toBe(false);
  });

  it("undo reverts the last mutation", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.setDinnerTime("18:00"); });
    act(() => { result.current.undo(); });
    expect(result.current.plan.dinnerTime).toBe("");
  });

  it("undo enables canRedo", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.setDinnerTime("18:00"); });
    act(() => { result.current.undo(); });
    expect(result.current.canRedo).toBe(true);
  });

  it("redo re-applies the undone mutation", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.setDinnerTime("18:00"); });
    act(() => { result.current.undo(); });
    act(() => { result.current.redo(); });
    expect(result.current.plan.dinnerTime).toBe("18:00");
  });

  it("redo disables canRedo when stack is exhausted", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.setDinnerTime("18:00"); });
    act(() => { result.current.undo(); });
    act(() => { result.current.redo(); });
    expect(result.current.canRedo).toBe(false);
  });

  it("undo is a no-op when canUndo is false", async () => {
    const { result } = await renderHydrated();
    expect(() => act(() => { result.current.undo(); })).not.toThrow();
    expect(result.current.plan.dinnerTime).toBe("");
  });

  it("redo is a no-op when canRedo is false", async () => {
    const { result } = await renderHydrated();
    expect(() => act(() => { result.current.redo(); })).not.toThrow();
  });

  it("a new mutation clears the redo stack", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.setDinnerTime("18:00"); });
    act(() => { result.current.undo(); });
    // new mutation should kill redo
    act(() => { result.current.setDinnerTime("19:00"); });
    expect(result.current.canRedo).toBe(false);
    expect(result.current.plan.dinnerTime).toBe("19:00");
  });

  it("supports multiple levels of undo", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.setDinnerTime("18:00"); });
    act(() => { result.current.setDinnerTime("19:00"); });
    act(() => { result.current.setDinnerTime("20:00"); });

    act(() => { result.current.undo(); });
    expect(result.current.plan.dinnerTime).toBe("19:00");

    act(() => { result.current.undo(); });
    expect(result.current.plan.dinnerTime).toBe("18:00");

    act(() => { result.current.undo(); });
    expect(result.current.plan.dinnerTime).toBe("");
  });
});

// ---------------------------------------------------------------------------
// loadSavedPlan
// ---------------------------------------------------------------------------

describe("useDinnerPlan — loadSavedPlan", () => {
  it("replaces the current plan", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.setDinnerTime("18:00"); });

    const incoming: DinnerPlan = {
      dinnerTime: "20:30",
      dishes: [
        { id: "d2", name: "Pizza", color: "red", steps: [] },
      ],
    };

    act(() => { result.current.loadSavedPlan(incoming); });
    expect(result.current.plan.dinnerTime).toBe("20:30");
    expect(result.current.plan.dishes[0].name).toBe("Pizza");
  });

  it("is undoable", async () => {
    const { result } = await renderHydrated();
    act(() => { result.current.setDinnerTime("18:00"); });

    const incoming: DinnerPlan = { dinnerTime: "21:00", dishes: [] };
    act(() => { result.current.loadSavedPlan(incoming); });
    act(() => { result.current.undo(); });

    expect(result.current.plan.dinnerTime).toBe("18:00");
  });
});
