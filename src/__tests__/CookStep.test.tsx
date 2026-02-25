import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CookStep } from "@/components/cook/CookStep";
import type { ScheduledStep } from "@/lib/types";

function makeStep(overrides: Partial<ScheduledStep> = {}): ScheduledStep {
  return {
    id: "s1",
    dishId: "d1",
    dishName: "Roast",
    dishColor: "orange",
    description: "Roast chicken",
    durationMinutes: 60,
    estimated: false,
    startTime: new Date("2026-02-24T17:00:00"),
    endTime: new Date("2026-02-24T18:00:00"),
    startMinutesBeforeDinner: 60,
    ...overrides,
  };
}

describe("CookStep — rendering", () => {
  it("renders the dish name", () => {
    render(<CookStep step={makeStep()} elapsedSeconds={0} onDone={vi.fn()} onSkip={vi.fn()} isLastStep={false} />);
    expect(screen.getByText("Roast")).toBeInTheDocument();
  });

  it("renders the step description", () => {
    render(<CookStep step={makeStep()} elapsedSeconds={0} onDone={vi.fn()} onSkip={vi.fn()} isLastStep={false} />);
    expect(screen.getByText("Roast chicken")).toBeInTheDocument();
  });

  it("renders the 'NOW' badge", () => {
    render(<CookStep step={makeStep()} elapsedSeconds={0} onDone={vi.fn()} onSkip={vi.fn()} isLastStep={false} />);
    expect(screen.getByText("NOW")).toBeInTheDocument();
  });

  it("renders the Done button", () => {
    render(<CookStep step={makeStep()} elapsedSeconds={0} onDone={vi.fn()} onSkip={vi.fn()} isLastStep={false} />);
    expect(screen.getByRole("button", { name: /done/i })).toBeInTheDocument();
  });

  it("renders the Skip button when not the last step", () => {
    render(<CookStep step={makeStep()} elapsedSeconds={0} onDone={vi.fn()} onSkip={vi.fn()} isLastStep={false} />);
    expect(screen.getByRole("button", { name: /skip/i })).toBeInTheDocument();
  });

  it("hides the Skip button when isLastStep is true", () => {
    render(<CookStep step={makeStep()} elapsedSeconds={0} onDone={vi.fn()} onSkip={vi.fn()} isLastStep={true} />);
    expect(screen.queryByRole("button", { name: /skip/i })).not.toBeInTheDocument();
  });

  it("renders estimated label when step is estimated", () => {
    render(<CookStep step={makeStep({ estimated: true })} elapsedSeconds={0} onDone={vi.fn()} onSkip={vi.fn()} isLastStep={false} />);
    expect(screen.getByText("(est.)")).toBeInTheDocument();
  });

  it("does not render estimated label when not estimated", () => {
    render(<CookStep step={makeStep({ estimated: false })} elapsedSeconds={0} onDone={vi.fn()} onSkip={vi.fn()} isLastStep={false} />);
    expect(screen.queryByText("(est.)")).not.toBeInTheDocument();
  });
});

describe("CookStep — timer display", () => {
  it("shows 00:00 when elapsedSeconds is 0", () => {
    render(<CookStep step={makeStep()} elapsedSeconds={0} onDone={vi.fn()} onSkip={vi.fn()} isLastStep={false} />);
    expect(screen.getByText("00:00")).toBeInTheDocument();
  });

  it("shows correct time format for elapsed seconds", () => {
    render(<CookStep step={makeStep()} elapsedSeconds={125} onDone={vi.fn()} onSkip={vi.fn()} isLastStep={false} />);
    expect(screen.getByText("02:05")).toBeInTheDocument();
  });

  it("shows overtime percentage when elapsed > scheduled", () => {
    // step is 60 min = 3600 seconds. 4500 seconds = 75% overtime
    render(<CookStep step={makeStep()} elapsedSeconds={4500} onDone={vi.fn()} onSkip={vi.fn()} isLastStep={false} />);
    expect(screen.getByText(/\+25%/)).toBeInTheDocument();
  });
});

describe("CookStep — callbacks", () => {
  it("calls onDone when Done button is clicked", () => {
    const onDone = vi.fn();
    render(<CookStep step={makeStep()} elapsedSeconds={0} onDone={onDone} onSkip={vi.fn()} isLastStep={false} />);
    fireEvent.click(screen.getByRole("button", { name: /done/i }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("calls onSkip when Skip button is clicked", () => {
    const onSkip = vi.fn();
    render(<CookStep step={makeStep()} elapsedSeconds={0} onDone={vi.fn()} onSkip={onSkip} isLastStep={false} />);
    fireEvent.click(screen.getByRole("button", { name: /skip/i }));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });
});
