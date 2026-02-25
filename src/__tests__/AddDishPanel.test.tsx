import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AddDishPanel } from "@/components/setup/AddDishPanel";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function setup(onAdd = vi.fn(), onClose = vi.fn()) {
  render(<AddDishPanel onAdd={onAdd} onClose={onClose} />);
  return { onAdd, onClose };
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

describe("AddDishPanel — rendering", () => {
  it("renders the 'Add a Dish' heading", () => {
    setup();
    expect(screen.getByText("Add a Dish")).toBeInTheDocument();
  });

  it("renders URL tab button", () => {
    setup();
    expect(screen.getByRole("button", { name: /paste a url/i })).toBeInTheDocument();
  });

  it("renders Add Manually tab button", () => {
    setup();
    expect(screen.getByRole("button", { name: /add manually/i })).toBeInTheDocument();
  });

  it("starts on the URL tab with URL input visible", () => {
    setup();
    expect(screen.getByPlaceholderText(/allrecipes/i)).toBeInTheDocument();
  });

  it("calls onClose when the × button is clicked", () => {
    const onClose = vi.fn();
    render(<AddDishPanel onAdd={vi.fn()} onClose={onClose} />);
    // Find the header × close button (2xl text)
    const closeBtn = screen.getAllByRole("button").find(
      (b) => b.textContent === "×"
    );
    fireEvent.click(closeBtn!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// URL tab
// ---------------------------------------------------------------------------

describe("AddDishPanel — URL tab", () => {
  it("Fetch button is disabled when URL is empty", () => {
    setup();
    const fetchBtn = screen.getByRole("button", { name: /fetch/i });
    expect(fetchBtn).toBeDisabled();
  });

  it("Fetch button is enabled when URL is filled", () => {
    setup();
    fireEvent.change(screen.getByPlaceholderText(/allrecipes/i), {
      target: { value: "https://example.com/recipe" },
    });
    expect(screen.getByRole("button", { name: /fetch/i })).not.toBeDisabled();
  });

  it("shows error message on fetch failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Recipe not found" }),
    }));
    setup();
    fireEvent.change(screen.getByPlaceholderText(/allrecipes/i), {
      target: { value: "https://example.com/recipe" },
    });
    fireEvent.click(screen.getByRole("button", { name: /fetch/i }));
    await waitFor(() => {
      expect(screen.getByText("Recipe not found")).toBeInTheDocument();
    });
    vi.unstubAllGlobals();
  });

  it("shows network error when fetch throws", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Network error")));
    setup();
    fireEvent.change(screen.getByPlaceholderText(/allrecipes/i), {
      target: { value: "https://example.com/recipe" },
    });
    fireEvent.click(screen.getByRole("button", { name: /fetch/i }));
    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument();
    });
    vi.unstubAllGlobals();
  });

  it("shows fetched steps on success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        name: "Spaghetti",
        steps: [
          { description: "Boil water", durationMinutes: 10, estimated: false },
        ],
      }),
    }));
    setup();
    fireEvent.change(screen.getByPlaceholderText(/allrecipes/i), {
      target: { value: "https://example.com/recipe" },
    });
    fireEvent.click(screen.getByRole("button", { name: /fetch/i }));
    await waitFor(() => {
      expect(screen.getByDisplayValue("Spaghetti")).toBeInTheDocument();
    });
    vi.unstubAllGlobals();
  });

  it("calls onAdd with fetched name and steps on confirm", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        name: "Spaghetti",
        steps: [
          { description: "Boil water", durationMinutes: 10, estimated: false },
        ],
      }),
    }));
    const onAdd = vi.fn();
    const onClose = vi.fn();
    render(<AddDishPanel onAdd={onAdd} onClose={onClose} />);
    fireEvent.change(screen.getByPlaceholderText(/allrecipes/i), {
      target: { value: "https://example.com/recipe" },
    });
    fireEvent.click(screen.getByRole("button", { name: /fetch/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /add to plan/i })).not.toBeDisabled();
    });
    fireEvent.click(screen.getByRole("button", { name: /add to plan/i }));
    expect(onAdd).toHaveBeenCalledWith(
      "Spaghetti",
      expect.arrayContaining([expect.objectContaining({ description: "Boil water" })]),
      undefined
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});

// ---------------------------------------------------------------------------
// Manual tab
// ---------------------------------------------------------------------------

describe("AddDishPanel — manual tab", () => {
  it("switches to manual tab on click", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: /add manually/i }));
    expect(screen.getByPlaceholderText(/roast chicken/i)).toBeInTheDocument();
  });

  it("Add to plan button is disabled when name is empty", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: /add manually/i }));
    expect(screen.getByRole("button", { name: /add to plan/i })).toBeDisabled();
  });

  it("Add to plan button is enabled when name and step are filled", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: /add manually/i }));
    fireEvent.change(screen.getByPlaceholderText(/roast chicken/i), {
      target: { value: "Pasta" },
    });
    const descTextarea = screen.getByPlaceholderText("Step description…");
    fireEvent.change(descTextarea, { target: { value: "Boil water" } });
    expect(screen.getByRole("button", { name: /add to plan/i })).not.toBeDisabled();
  });

  it("calls onAdd with entered details on confirm", () => {
    const onAdd = vi.fn();
    const onClose = vi.fn();
    render(<AddDishPanel onAdd={onAdd} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: /add manually/i }));
    fireEvent.change(screen.getByPlaceholderText(/roast chicken/i), {
      target: { value: "Pasta" },
    });
    const descTextarea = screen.getByPlaceholderText("Step description…");
    fireEvent.change(descTextarea, { target: { value: "Boil water" } });
    fireEvent.click(screen.getByRole("button", { name: /add to plan/i }));
    expect(onAdd).toHaveBeenCalledWith(
      "Pasta",
      expect.arrayContaining([expect.objectContaining({ description: "Boil water" })]),
      undefined
    );
  });

  it("clicking '+ Add step' adds a new step row", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: /add manually/i }));
    const allStepTextareas = () => screen.getAllByPlaceholderText("Step description…");
    expect(allStepTextareas()).toHaveLength(1);

    // Find the add step button in the manual section
    fireEvent.click(screen.getByText("+ Add step"));
    expect(allStepTextareas()).toHaveLength(2);
  });

  it("passes bufferMinutes to onAdd when set", () => {
    const onAdd = vi.fn();
    render(<AddDishPanel onAdd={onAdd} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /add manually/i }));
    fireEvent.change(screen.getByPlaceholderText(/roast chicken/i), {
      target: { value: "Roast" },
    });
    const descTextarea = screen.getByPlaceholderText("Step description…");
    fireEvent.change(descTextarea, { target: { value: "Roast chicken" } });

    // Set buffer minutes
    const bufferInput = screen.getByPlaceholderText("0");
    fireEvent.change(bufferInput, { target: { value: "15" } });

    fireEvent.click(screen.getByRole("button", { name: /add to plan/i }));
    expect(onAdd).toHaveBeenCalledWith("Roast", expect.any(Array), 15);
  });
});
