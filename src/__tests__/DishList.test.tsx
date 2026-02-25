import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DishList } from "@/components/setup/DishList";
import type { Dish } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeDish(overrides: Partial<Dish> = {}): Dish {
  return {
    id: "d1",
    name: "Pasta",
    color: "orange",
    steps: [
      { id: "s1", dishId: "d1", dishName: "Pasta", description: "Boil water", durationMinutes: 10, estimated: false },
      { id: "s2", dishId: "d1", dishName: "Pasta", description: "Cook pasta", durationMinutes: 12, estimated: false },
    ],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

describe("DishList — empty state", () => {
  it("renders empty message when no dishes", () => {
    render(<DishList dishes={[]} onRemove={vi.fn()} />);
    expect(screen.getByText(/no dishes yet/i)).toBeInTheDocument();
  });

  it("does not render any dish card when dishes is empty", () => {
    render(<DishList dishes={[]} onRemove={vi.fn()} />);
    expect(screen.queryByText("Pasta")).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Dish card rendering
// ---------------------------------------------------------------------------

describe("DishList — dish card", () => {
  it("renders the dish name", () => {
    render(<DishList dishes={[makeDish()]} onRemove={vi.fn()} />);
    expect(screen.getByText("Pasta")).toBeInTheDocument();
  });

  it("renders step count", () => {
    render(<DishList dishes={[makeDish()]} onRemove={vi.fn()} />);
    expect(screen.getByText(/2 steps/i)).toBeInTheDocument();
  });

  it("renders total minutes (sum of step durations)", () => {
    render(<DishList dishes={[makeDish()]} onRemove={vi.fn()} />);
    expect(screen.getByText(/22 min/)).toBeInTheDocument();
  });

  it("renders multiple dishes", () => {
    const dishes = [
      makeDish({ id: "d1", name: "Pasta" }),
      makeDish({ id: "d2", name: "Soup" }),
    ];
    render(<DishList dishes={dishes} onRemove={vi.fn()} />);
    expect(screen.getByText("Pasta")).toBeInTheDocument();
    expect(screen.getByText("Soup")).toBeInTheDocument();
  });

  it("shows '1 step' (singular) for a single step dish", () => {
    const dish = makeDish({ steps: [
      { id: "s1", dishId: "d1", dishName: "Pasta", description: "Cook", durationMinutes: 5, estimated: false },
    ] });
    render(<DishList dishes={[dish]} onRemove={vi.fn()} />);
    expect(screen.getByText(/1 step[^s]/)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Buffer badge
// ---------------------------------------------------------------------------

describe("DishList — buffer badge", () => {
  it("shows buffer badge when bufferMinutes > 0", () => {
    const dish = makeDish({ bufferMinutes: 10 });
    render(<DishList dishes={[dish]} onRemove={vi.fn()} />);
    expect(screen.getByText(/\+10 min buffer/)).toBeInTheDocument();
  });

  it("does not show buffer badge when bufferMinutes is 0", () => {
    const dish = makeDish({ bufferMinutes: 0 });
    render(<DishList dishes={[dish]} onRemove={vi.fn()} />);
    expect(screen.queryByText(/buffer/)).not.toBeInTheDocument();
  });

  it("does not show buffer badge when bufferMinutes is undefined", () => {
    const dish = makeDish({ bufferMinutes: undefined });
    render(<DishList dishes={[dish]} onRemove={vi.fn()} />);
    expect(screen.queryByText(/buffer/)).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Expand / collapse steps
// ---------------------------------------------------------------------------

describe("DishList — expand / collapse", () => {
  it("steps are not shown before expanding", () => {
    render(<DishList dishes={[makeDish()]} onRemove={vi.fn()} />);
    expect(screen.queryByText("Boil water")).not.toBeInTheDocument();
  });

  it("clicking the dish row expands step list", () => {
    render(<DishList dishes={[makeDish()]} onRemove={vi.fn()} />);
    fireEvent.click(screen.getByText("Pasta"));
    expect(screen.getByText("Boil water")).toBeInTheDocument();
    expect(screen.getByText("Cook pasta")).toBeInTheDocument();
  });

  it("clicking again collapses the step list", () => {
    render(<DishList dishes={[makeDish()]} onRemove={vi.fn()} />);
    fireEvent.click(screen.getByText("Pasta"));
    fireEvent.click(screen.getByText("Pasta"));
    expect(screen.queryByText("Boil water")).not.toBeInTheDocument();
  });

  it("shows 'Remove dish' button only when expanded", () => {
    render(<DishList dishes={[makeDish()]} onRemove={vi.fn()} />);
    expect(screen.queryByText(/remove dish/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Pasta"));
    expect(screen.getByText(/remove dish/i)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// onRemove callback
// ---------------------------------------------------------------------------

describe("DishList — onRemove", () => {
  it("calls onRemove with the correct dish id", () => {
    const onRemove = vi.fn();
    render(<DishList dishes={[makeDish()]} onRemove={onRemove} />);
    fireEvent.click(screen.getByText("Pasta"));
    fireEvent.click(screen.getByText(/remove dish/i));
    expect(onRemove).toHaveBeenCalledWith("d1");
  });

  it("calls correct onRemove for the right dish in a multi-dish list", () => {
    const onRemove = vi.fn();
    const dishes = [
      makeDish({ id: "d1", name: "Pasta" }),
      makeDish({ id: "d2", name: "Soup" }),
    ];
    render(<DishList dishes={dishes} onRemove={onRemove} />);
    // Expand Soup and remove it
    fireEvent.click(screen.getByText("Soup"));
    fireEvent.click(screen.getByText(/remove dish/i));
    expect(onRemove).toHaveBeenCalledWith("d2");
  });
});
