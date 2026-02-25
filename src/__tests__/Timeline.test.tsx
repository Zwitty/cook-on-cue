import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Timeline } from "@/components/timeline/Timeline";
import type { ScheduledStep } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeStep(id: string, overrides: Partial<ScheduledStep> = {}): ScheduledStep {
  return {
    id,
    dishId: "d1",
    dishName: "Pasta",
    dishColor: "orange",
    description: `Step ${id}`,
    durationMinutes: 10,
    estimated: false,
    startTime: new Date(2026, 1, 24, 17, 0 + parseInt(id) * 10, 0),
    endTime: new Date(2026, 1, 24, 17, 10 + parseInt(id) * 10, 0),
    startMinutesBeforeDinner: 60 - parseInt(id) * 10,
    ...overrides,
  };
}

describe("Timeline — empty state", () => {
  it("shows 'No steps to display' when steps array is empty", () => {
    render(<Timeline steps={[]} dinnerTime="18:00" checkedIds={new Set()} onToggle={vi.fn()} />);
    expect(screen.getByText(/no steps to display/i)).toBeInTheDocument();
  });
});

describe("Timeline — with steps", () => {
  it("renders step descriptions", () => {
    const steps = [makeStep("1"), makeStep("2")];
    render(<Timeline steps={steps} dinnerTime="18:00" checkedIds={new Set()} onToggle={vi.fn()} />);
    expect(screen.getByText("Step 1")).toBeInTheDocument();
    expect(screen.getByText("Step 2")).toBeInTheDocument();
  });

  it("renders the Dinner marker", () => {
    const steps = [makeStep("1")];
    render(<Timeline steps={steps} dinnerTime="18:00" checkedIds={new Set()} onToggle={vi.fn()} />);
    expect(screen.getByText("Dinner")).toBeInTheDocument();
  });

  it("passes checkedIds down to TimelineItems so checked steps show as completed", () => {
    const steps = [makeStep("1")];
    const { rerender } = render(
      <Timeline steps={steps} dinnerTime="18:00" checkedIds={new Set()} onToggle={vi.fn()} />
    );
    expect(screen.getByRole("button", { name: /mark complete/i })).toBeInTheDocument();

    rerender(
      <Timeline steps={steps} dinnerTime="18:00" checkedIds={new Set(["1"])} onToggle={vi.fn()} />
    );
    expect(screen.getByRole("button", { name: /mark incomplete/i })).toBeInTheDocument();
  });

  it("calls onToggle with the step id when a step is checked", () => {
    const onToggle = vi.fn();
    const steps = [makeStep("1")];
    render(<Timeline steps={steps} dinnerTime="18:00" checkedIds={new Set()} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole("button", { name: /mark complete/i }));
    expect(onToggle).toHaveBeenCalledWith("1");
  });
});
