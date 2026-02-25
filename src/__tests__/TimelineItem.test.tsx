import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TimelineItem } from "@/components/timeline/TimelineItem";
import type { ScheduledStep } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeStep(overrides: Partial<ScheduledStep> = {}): ScheduledStep {
  return {
    id: "s1",
    dishId: "d1",
    dishName: "Pasta",
    dishColor: "orange",
    description: "Boil water",
    durationMinutes: 10,
    estimated: false,
    startTime: new Date("2026-02-24T18:00:00"),
    endTime: new Date("2026-02-24T18:10:00"),
    startMinutesBeforeDinner: 30,
    ...overrides,
  };
}

function setup(
  overrides: Partial<ScheduledStep> = {},
  checked = false,
  onToggle = vi.fn()
) {
  render(<TimelineItem step={makeStep(overrides)} checked={checked} onToggle={onToggle} />);
  return { onToggle };
}

// ---------------------------------------------------------------------------
// Basic rendering
// ---------------------------------------------------------------------------

describe("TimelineItem — rendering", () => {
  it("renders the step description", () => {
    setup();
    expect(screen.getByText("Boil water")).toBeInTheDocument();
  });

  it("renders the dish badge with dish name", () => {
    setup();
    expect(screen.getByText("Pasta")).toBeInTheDocument();
  });

  it("renders the duration", () => {
    setup();
    expect(screen.getByText(/10 min/)).toBeInTheDocument();
  });

  it("renders (est.) label when step is estimated", () => {
    setup({ estimated: true });
    expect(screen.getByText("(est.)")).toBeInTheDocument();
  });

  it("does not render (est.) when not estimated", () => {
    setup({ estimated: false });
    expect(screen.queryByText("(est.)")).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Checked state
// ---------------------------------------------------------------------------

describe("TimelineItem — checked state", () => {
  it("description has line-through when checked", () => {
    setup({}, true);
    const p = screen.getByText("Boil water");
    expect(p.className).toMatch(/line-through/);
  });

  it("description does not have line-through when unchecked", () => {
    setup({}, false);
    const p = screen.getByText("Boil water");
    expect(p.className).not.toMatch(/line-through/);
  });

  it("check button shows checkmark SVG when checked", () => {
    setup({}, true);
    // The button for checked has aria-label "Mark incomplete"
    const btn = screen.getByRole("button", { name: /mark incomplete/i });
    expect(btn.querySelector("svg")).toBeInTheDocument();
  });

  it("check button shows no SVG when unchecked", () => {
    setup({}, false);
    const btn = screen.getByRole("button", { name: /mark complete/i });
    expect(btn.querySelector("svg")).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Passive step
// ---------------------------------------------------------------------------

describe("TimelineItem — passive step", () => {
  it("renders 'passive' label for passive steps", () => {
    setup({ stepType: "passive" });
    expect(screen.getByText("passive")).toBeInTheDocument();
  });

  it("does not render 'passive' label for active steps", () => {
    setup({ stepType: "active" });
    expect(screen.queryByText("passive")).not.toBeInTheDocument();
  });

  it("card has dashed border class for passive steps", () => {
    const { container } = render(
      <TimelineItem step={makeStep({ stepType: "passive" })} checked={false} onToggle={vi.fn()} />
    );
    const card = container.querySelector(".border-dashed");
    expect(card).not.toBeNull();
  });

  it("card does not have dashed border class for active steps", () => {
    const { container } = render(
      <TimelineItem step={makeStep({ stepType: "active" })} checked={false} onToggle={vi.fn()} />
    );
    const card = container.querySelector(".border-dashed");
    expect(card).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

describe("TimelineItem — notes", () => {
  it("does not show notes section when step has no notes", () => {
    setup({ notes: undefined });
    expect(screen.queryByText("Note")).not.toBeInTheDocument();
  });

  it("shows 'Note' toggle button when step has notes", () => {
    setup({ notes: "Don't overcook" });
    expect(screen.getByText("Note")).toBeInTheDocument();
  });

  it("notes content is hidden by default", () => {
    setup({ notes: "Don't overcook" });
    expect(screen.queryByText("Don't overcook")).not.toBeInTheDocument();
  });

  it("clicking 'Note' button expands the notes", () => {
    setup({ notes: "Don't overcook" });
    fireEvent.click(screen.getByText("Note"));
    expect(screen.getByText("Don't overcook")).toBeInTheDocument();
  });

  it("clicking 'Note' button again collapses the notes", () => {
    setup({ notes: "Don't overcook" });
    fireEvent.click(screen.getByText("Note"));
    fireEvent.click(screen.getByText("Note"));
    expect(screen.queryByText("Don't overcook")).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// onToggle callback & vibration
// ---------------------------------------------------------------------------

describe("TimelineItem — onToggle / vibration", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", { vibrate: vi.fn() });
  });

  it("calls onToggle when check button is clicked", () => {
    const onToggle = vi.fn();
    render(<TimelineItem step={makeStep()} checked={false} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole("button", { name: /mark complete/i }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("calls navigator.vibrate when marking an unchecked step as complete", () => {
    render(<TimelineItem step={makeStep()} checked={false} onToggle={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /mark complete/i }));
    expect(navigator.vibrate).toHaveBeenCalledWith(50);
  });

  it("does not call navigator.vibrate when unchecking a checked step", () => {
    render(<TimelineItem step={makeStep()} checked={true} onToggle={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /mark incomplete/i }));
    expect(navigator.vibrate).not.toHaveBeenCalled();
  });
});
