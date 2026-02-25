"use client";

import { useState } from "react";

export type StepDraft = {
  description: string;
  durationMinutes: number;
  /** true when duration was guessed by the parser — user should review */
  estimated?: boolean;
  /** Optional longer note shown below the step timeline card */
  notes?: string;
  /** Whether this step needs active attention or runs passively */
  stepType?: "active" | "passive";
};

type Props = {
  step: StepDraft;
  index: number;
  onChange: (index: number, updated: StepDraft) => void;
  onDelete: (index: number) => void;
  /** Pass drag-handle event listeners for reorder support */
  dragHandleProps?: React.HTMLAttributes<HTMLSpanElement>;
};

export function StepEditor({ step, index, onChange, onDelete, dragHandleProps }: Props) {
  const [showNotes, setShowNotes] = useState(!!step.notes);
  const durationRing = step.estimated
    ? "border-amber-500 ring-1 ring-amber-500"
    : "border-gray-700";
  const isPassive = step.stepType === "passive";

  return (
    <div className="flex gap-2 items-start">
      {/* Drag handle */}
      {dragHandleProps && (
        <span
          {...dragHandleProps}
          className="text-gray-600 hover:text-gray-400 cursor-grab active:cursor-grabbing mt-3 text-sm select-none shrink-0"
          aria-label="Drag to reorder"
        >
          ⠿
        </span>
      )}
      <span className="text-gray-500 text-sm mt-3 w-5 shrink-0 text-right">
        {index + 1}.
      </span>
      <div className="flex-1 min-w-0 space-y-1.5">
        <textarea
          rows={2}
          value={step.description}
          placeholder="Step description…"
          onChange={(e) => onChange(index, { ...step, description: e.target.value })}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white resize-none focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder-gray-600"
        />
        {/* Notes area */}
        {showNotes ? (
          <textarea
            rows={2}
            value={step.notes ?? ""}
            placeholder="Optional note (e.g. tips, substitutions)…"
            onChange={(e) => onChange(index, { ...step, notes: e.target.value || undefined })}
            className="w-full bg-gray-800 border border-amber-800/50 rounded-lg px-3 py-2 text-sm text-gray-300 resize-none focus:outline-none focus:ring-1 focus:ring-amber-500 placeholder-gray-600"
          />
        ) : null}
        {/* Action row: add note toggle + active/passive toggle */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setShowNotes((v) => !v);
              if (showNotes) onChange(index, { ...step, notes: undefined });
            }}
            className="text-xs text-gray-500 hover:text-amber-400 transition-colors"
          >
            {showNotes ? "Remove note" : "+ Add note"}
          </button>
          <button
            type="button"
            onClick={() =>
              onChange(index, { ...step, stepType: isPassive ? "active" : "passive" })
            }
            className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${
              isPassive
                ? "border-gray-600 text-gray-500 hover:border-gray-500"
                : "border-orange-700/50 text-orange-400 hover:border-orange-500"
            }`}
            title={isPassive ? "Mark as active (needs attention)" : "Mark as passive (hands-off)"}
          >
            {isPassive ? "Passive" : "Active"}
          </button>
        </div>
      </div>
      <div className="flex flex-col items-center gap-1 shrink-0">
        <input
          type="number"
          min={1}
          max={999}
          value={step.durationMinutes || ""}
          placeholder="min"
          onChange={(e) =>
            onChange(index, {
              ...step,
              durationMinutes: Math.max(1, parseInt(e.target.value) || 1),
              estimated: false,
            })
          }
          className={`w-16 bg-gray-800 rounded-lg px-2 py-2 text-sm text-white text-center focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder-gray-600 ${durationRing}`}
          title={step.estimated ? "Duration estimated — please review" : undefined}
        />
        <span className={`text-xs ${step.estimated ? "text-amber-500 font-medium" : "text-gray-600"}`}>
          {step.estimated ? "est." : "min"}
        </span>
      </div>
      <button
        onClick={() => onDelete(index)}
        className="text-gray-600 hover:text-red-400 transition-colors mt-2 text-lg leading-none"
        aria-label="Remove step"
      >
        ×
      </button>
    </div>
  );
}
