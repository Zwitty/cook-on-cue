import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PlanPicker } from "@/components/setup/PlanPicker";
import { saveSavedPlans } from "@/lib/storage";
import type { DinnerPlan } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const EMPTY_PLAN: DinnerPlan = { dinnerTime: "", dishes: [] };

const PASTA_PLAN: DinnerPlan = {
  dinnerTime: "18:00",
  dishes: [
    { id: "d1", name: "Pasta", color: "orange", steps: [] },
  ],
};

beforeEach(() => {
  localStorage.clear();
});

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

describe("PlanPicker — empty state", () => {
  it("renders the Saved Plans heading", () => {
    render(<PlanPicker currentPlan={EMPTY_PLAN} onLoad={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Saved Plans")).toBeInTheDocument();
  });

  it("shows 'No saved plans yet' when list is empty", () => {
    render(<PlanPicker currentPlan={EMPTY_PLAN} onLoad={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText(/no saved plans yet/i)).toBeInTheDocument();
  });

  it("pre-fills the save name input with the current plan's dish names", () => {
    render(<PlanPicker currentPlan={PASTA_PLAN} onLoad={vi.fn()} onClose={vi.fn()} />);
    const input = screen.getByPlaceholderText("Plan name…") as HTMLInputElement;
    expect(input.value).toBe("Pasta");
  });

  it("shows 'Empty plan' label when current plan has no dishes", () => {
    render(<PlanPicker currentPlan={EMPTY_PLAN} onLoad={vi.fn()} onClose={vi.fn()} />);
    const input = screen.getByPlaceholderText("Plan name…") as HTMLInputElement;
    expect(input.value).toBe("Empty plan");
  });
});

// ---------------------------------------------------------------------------
// Close button
// ---------------------------------------------------------------------------

describe("PlanPicker — close", () => {
  it("calls onClose when the × button is clicked", () => {
    const onClose = vi.fn();
    render(<PlanPicker currentPlan={EMPTY_PLAN} onLoad={vi.fn()} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when clicking the backdrop", () => {
    const onClose = vi.fn();
    const { container } = render(<PlanPicker currentPlan={EMPTY_PLAN} onLoad={vi.fn()} onClose={onClose} />);
    // The backdrop is the outermost div; click it directly
    const backdrop = container.firstChild as HTMLElement;
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// Save
// ---------------------------------------------------------------------------

describe("PlanPicker — save", () => {
  it("shows an error when Save is clicked with an empty name", () => {
    render(<PlanPicker currentPlan={EMPTY_PLAN} onLoad={vi.fn()} onClose={vi.fn()} />);
    const input = screen.getByPlaceholderText("Plan name…");
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));
    expect(screen.getByText(/enter a name/i)).toBeInTheDocument();
  });

  it("saves the plan and shows it in the list", () => {
    render(<PlanPicker currentPlan={PASTA_PLAN} onLoad={vi.fn()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));
    expect(screen.getByText("Pasta")).toBeInTheDocument();
  });

  it("clears the save name input after saving", () => {
    render(<PlanPicker currentPlan={PASTA_PLAN} onLoad={vi.fn()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));
    const input = screen.getByPlaceholderText("Plan name…") as HTMLInputElement;
    expect(input.value).toBe("");
  });
});

// ---------------------------------------------------------------------------
// Saved plans list
// ---------------------------------------------------------------------------

describe("PlanPicker — saved plans list", () => {
  function seedPlan() {
    saveSavedPlans([{
      id: "sp1",
      name: "Friday Roast",
      savedAt: new Date("2026-01-15T18:00:00").getTime(),
      plan: PASTA_PLAN,
    }]);
  }

  it("shows existing saved plans on mount", () => {
    seedPlan();
    render(<PlanPicker currentPlan={EMPTY_PLAN} onLoad={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Friday Roast")).toBeInTheDocument();
  });

  it("shows dish count on the saved plan entry", () => {
    seedPlan();
    render(<PlanPicker currentPlan={EMPTY_PLAN} onLoad={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText(/1 dish/)).toBeInTheDocument();
  });

  it("shows dinner time on the saved plan entry", () => {
    seedPlan();
    render(<PlanPicker currentPlan={EMPTY_PLAN} onLoad={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText(/dinner 18:00/)).toBeInTheDocument();
  });

  it("calls onLoad and onClose when Load is clicked", () => {
    seedPlan();
    const onLoad = vi.fn();
    const onClose = vi.fn();
    render(<PlanPicker currentPlan={EMPTY_PLAN} onLoad={onLoad} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: /^load$/i }));
    expect(onLoad).toHaveBeenCalledWith(PASTA_PLAN);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("removes a plan from the list when Delete is clicked", () => {
    seedPlan();
    render(<PlanPicker currentPlan={EMPTY_PLAN} onLoad={vi.fn()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));
    expect(screen.queryByText("Friday Roast")).not.toBeInTheDocument();
    expect(screen.getByText(/no saved plans yet/i)).toBeInTheDocument();
  });
});
