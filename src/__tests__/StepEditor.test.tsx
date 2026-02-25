import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { StepEditor, type StepDraft } from "@/components/setup/StepEditor";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeStep(overrides: Partial<StepDraft> = {}): StepDraft {
  return {
    description: "Boil water",
    durationMinutes: 10,
    estimated: false,
    ...overrides,
  };
}

function setup(step: StepDraft = makeStep(), onChangeMock = vi.fn(), onDeleteMock = vi.fn()) {
  render(
    <StepEditor step={step} index={0} onChange={onChangeMock} onDelete={onDeleteMock} />
  );
  return { onChange: onChangeMock, onDelete: onDeleteMock };
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

describe("StepEditor — rendering", () => {
  it("renders step number", () => {
    setup();
    expect(screen.getByText("1.")).toBeInTheDocument();
  });

  it("renders description in textarea", () => {
    setup();
    const textarea = screen.getByPlaceholderText("Step description…");
    expect((textarea as HTMLTextAreaElement).value).toBe("Boil water");
  });

  it("renders duration input with current value", () => {
    setup(makeStep({ durationMinutes: 15 }));
    const input = screen.getByPlaceholderText("min") as HTMLInputElement;
    expect(input.value).toBe("15");
  });

  it("shows 'min' label when not estimated", () => {
    setup(makeStep({ estimated: false }));
    expect(screen.getByText("min")).toBeInTheDocument();
  });

  it("shows 'est.' label when estimated", () => {
    setup(makeStep({ estimated: true }));
    expect(screen.getByText("est.")).toBeInTheDocument();
  });

  it("renders remove step button", () => {
    setup();
    expect(screen.getByRole("button", { name: /remove step/i })).toBeInTheDocument();
  });

  it("shows Active button by default (no stepType)", () => {
    setup();
    expect(screen.getByRole("button", { name: /active/i })).toBeInTheDocument();
  });

  it("shows Passive button when stepType is passive", () => {
    setup(makeStep({ stepType: "passive" }));
    expect(screen.getByRole("button", { name: /passive/i })).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Drag handle
// ---------------------------------------------------------------------------

describe("StepEditor — drag handle", () => {
  it("renders drag handle when dragHandleProps provided", () => {
    render(
      <StepEditor
        step={makeStep()}
        index={0}
        onChange={vi.fn()}
        onDelete={vi.fn()}
        dragHandleProps={{ "aria-label": "Drag to reorder" } as React.HTMLAttributes<HTMLSpanElement>}
      />
    );
    expect(screen.getByRole("generic", { name: /drag to reorder/i })).toBeInTheDocument();
  });

  it("does not render drag handle when dragHandleProps omitted", () => {
    setup();
    expect(screen.queryByLabelText("Drag to reorder")).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// onChange callbacks
// ---------------------------------------------------------------------------

describe("StepEditor — onChange", () => {
  it("calls onChange with updated description", () => {
    const onChange = vi.fn();
    setup(makeStep(), onChange);
    const textarea = screen.getByPlaceholderText("Step description…");
    fireEvent.change(textarea, { target: { value: "New description" } });
    expect(onChange).toHaveBeenCalledWith(0, expect.objectContaining({ description: "New description" }));
  });

  it("calls onChange with updated duration and clears estimated flag", () => {
    const onChange = vi.fn();
    setup(makeStep({ estimated: true }), onChange);
    const input = screen.getByPlaceholderText("min");
    fireEvent.change(input, { target: { value: "20" } });
    expect(onChange).toHaveBeenCalledWith(0, expect.objectContaining({ durationMinutes: 20, estimated: false }));
  });

  it("clamps duration to 1 when 0 entered", () => {
    const onChange = vi.fn();
    setup(makeStep(), onChange);
    const input = screen.getByPlaceholderText("min");
    fireEvent.change(input, { target: { value: "0" } });
    expect(onChange).toHaveBeenCalledWith(0, expect.objectContaining({ durationMinutes: 1 }));
  });

  it("calls onChange with toggled stepType active→passive", () => {
    const onChange = vi.fn();
    setup(makeStep({ stepType: "active" }), onChange);
    fireEvent.click(screen.getByRole("button", { name: /active/i }));
    expect(onChange).toHaveBeenCalledWith(0, expect.objectContaining({ stepType: "passive" }));
  });

  it("calls onChange with toggled stepType passive→active", () => {
    const onChange = vi.fn();
    setup(makeStep({ stepType: "passive" }), onChange);
    fireEvent.click(screen.getByRole("button", { name: /passive/i }));
    expect(onChange).toHaveBeenCalledWith(0, expect.objectContaining({ stepType: "active" }));
  });
});

// ---------------------------------------------------------------------------
// onDelete callback
// ---------------------------------------------------------------------------

describe("StepEditor — onDelete", () => {
  it("calls onDelete with the correct index", () => {
    const onDelete = vi.fn();
    setup(makeStep(), vi.fn(), onDelete);
    fireEvent.click(screen.getByRole("button", { name: /remove step/i }));
    expect(onDelete).toHaveBeenCalledWith(0);
  });
});

// ---------------------------------------------------------------------------
// Notes toggling
// ---------------------------------------------------------------------------

describe("StepEditor — notes", () => {
  it("shows '+ Add note' by default", () => {
    setup();
    expect(screen.getByText("+ Add note")).toBeInTheDocument();
  });

  it("clicking '+ Add note' reveals the notes textarea", () => {
    setup();
    fireEvent.click(screen.getByText("+ Add note"));
    expect(screen.getByPlaceholderText(/optional note/i)).toBeInTheDocument();
  });

  it("clicking '+ Add note' changes button to 'Remove note'", () => {
    setup();
    fireEvent.click(screen.getByText("+ Add note"));
    expect(screen.getByText("Remove note")).toBeInTheDocument();
  });

  it("clicking 'Remove note' hides the notes textarea and calls onChange with notes undefined", () => {
    const onChange = vi.fn();
    setup(makeStep({ notes: "existing note" }), onChange);
    // notes area is visible because step.notes is set (showNotes starts true)
    fireEvent.click(screen.getByText("Remove note"));
    expect(screen.queryByPlaceholderText(/optional note/i)).not.toBeInTheDocument();
    expect(onChange).toHaveBeenCalledWith(0, expect.objectContaining({ notes: undefined }));
  });

  it("shows existing notes when step.notes is provided", () => {
    setup(makeStep({ notes: "Don't overcook" }));
    const notesArea = screen.getByPlaceholderText(/optional note/i) as HTMLTextAreaElement;
    expect(notesArea.value).toBe("Don't overcook");
  });

  it("editing notes calls onChange with updated notes", () => {
    const onChange = vi.fn();
    setup(makeStep({ notes: "tip" }), onChange);
    const notesArea = screen.getByPlaceholderText(/optional note/i);
    fireEvent.change(notesArea, { target: { value: "new tip" } });
    expect(onChange).toHaveBeenCalledWith(0, expect.objectContaining({ notes: "new tip" }));
  });
});
