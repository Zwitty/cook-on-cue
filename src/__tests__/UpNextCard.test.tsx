import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { UpNextCard } from "@/components/cook/UpNextCard";
import type { ScheduledStep } from "@/lib/types";

function makeStep(overrides: Partial<ScheduledStep> = {}): ScheduledStep {
  return {
    id: "s1",
    dishId: "d1",
    dishName: "Pasta",
    dishColor: "orange",
    description: "Boil water",
    durationMinutes: 10,
    estimated: false,
    startTime: new Date("2026-02-24T17:50:00"),
    endTime: new Date("2026-02-24T18:00:00"),
    startMinutesBeforeDinner: 10,
    ...overrides,
  };
}

describe("UpNextCard", () => {
  it("renders the dish name", () => {
    render(<UpNextCard step={makeStep()} />);
    expect(screen.getByText("Pasta")).toBeInTheDocument();
  });

  it("renders the step description", () => {
    render(<UpNextCard step={makeStep()} />);
    expect(screen.getByText("Boil water")).toBeInTheDocument();
  });

  it("renders the duration in minutes", () => {
    render(<UpNextCard step={makeStep({ durationMinutes: 15 })} />);
    expect(screen.getByText("15 min")).toBeInTheDocument();
  });

  it("renders with a different dish color without errors", () => {
    const { container } = render(<UpNextCard step={makeStep({ dishColor: "teal" })} />);
    expect(container.firstChild).not.toBeNull();
  });

  it("renders with an unknown color gracefully", () => {
    const { container } = render(<UpNextCard step={makeStep({ dishColor: "unknown-color" })} />);
    expect(container.firstChild).not.toBeNull();
  });
});
