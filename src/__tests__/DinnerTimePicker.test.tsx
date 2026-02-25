import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DinnerTimePicker } from "@/components/setup/DinnerTimePicker";

describe("DinnerTimePicker", () => {
  it("renders the heading", () => {
    render(<DinnerTimePicker value="" onChange={vi.fn()} onConfirm={vi.fn()} />);
    expect(screen.getByText(/when is dinner/i)).toBeInTheDocument();
  });

  it("shows the current value in the time input", () => {
    render(<DinnerTimePicker value="18:30" onChange={vi.fn()} onConfirm={vi.fn()} />);
    const input = screen.getByDisplayValue("18:30");
    expect(input).toBeInTheDocument();
  });

  it("calls onChange when the input changes", () => {
    const onChange = vi.fn();
    render(<DinnerTimePicker value="18:00" onChange={onChange} onConfirm={vi.fn()} />);
    const input = screen.getByDisplayValue("18:00");
    fireEvent.change(input, { target: { value: "19:00" } });
    expect(onChange).toHaveBeenCalledWith("19:00");
  });

  it("the confirm button is disabled when value is empty", () => {
    render(<DinnerTimePicker value="" onChange={vi.fn()} onConfirm={vi.fn()} />);
    const btn = screen.getByRole("button");
    expect(btn).toBeDisabled();
  });

  it("the confirm button is enabled when value is set", () => {
    render(<DinnerTimePicker value="18:00" onChange={vi.fn()} onConfirm={vi.fn()} />);
    const btn = screen.getByRole("button");
    expect(btn).not.toBeDisabled();
  });

  it("calls onConfirm when the button is clicked", () => {
    const onConfirm = vi.fn();
    render(<DinnerTimePicker value="18:00" onChange={vi.fn()} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
