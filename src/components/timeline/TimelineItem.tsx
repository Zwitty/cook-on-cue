"use client";

import { useState } from "react";
import type { ScheduledStep } from "@/lib/types";
import { formatTime } from "@/lib/timelineCalculator";

const COLOR_DOT: Record<string, string> = {
  red: "bg-red-500 ring-red-900",
  orange: "bg-orange-500 ring-orange-900",
  amber: "bg-amber-500 ring-amber-900",
  green: "bg-green-500 ring-green-900",
  teal: "bg-teal-500 ring-teal-900",
  blue: "bg-blue-500 ring-blue-900",
  violet: "bg-violet-500 ring-violet-900",
  pink: "bg-pink-500 ring-pink-900",
};

const COLOR_BADGE: Record<string, string> = {
  red: "bg-red-900/40 text-red-300",
  orange: "bg-orange-900/40 text-orange-300",
  amber: "bg-amber-900/40 text-amber-300",
  green: "bg-green-900/40 text-green-300",
  teal: "bg-teal-900/40 text-teal-300",
  blue: "bg-blue-900/40 text-blue-300",
  violet: "bg-violet-900/40 text-violet-300",
  pink: "bg-pink-900/40 text-pink-300",
};

// Border color for the unchecked circle button
const COLOR_BORDER: Record<string, string> = {
  red: "border-red-500 hover:bg-red-500/20",
  orange: "border-orange-500 hover:bg-orange-500/20",
  amber: "border-amber-500 hover:bg-amber-500/20",
  green: "border-green-500 hover:bg-green-500/20",
  teal: "border-teal-500 hover:bg-teal-500/20",
  blue: "border-blue-500 hover:bg-blue-500/20",
  violet: "border-violet-500 hover:bg-violet-500/20",
  pink: "border-pink-500 hover:bg-pink-500/20",
};

// Filled color for the checked circle button
const COLOR_FILLED: Record<string, string> = {
  red: "bg-red-500 border-red-500",
  orange: "bg-orange-500 border-orange-500",
  amber: "bg-amber-500 border-amber-500",
  green: "bg-green-500 border-green-500",
  teal: "bg-teal-500 border-teal-500",
  blue: "bg-blue-500 border-blue-500",
  violet: "bg-violet-500 border-violet-500",
  pink: "bg-pink-500 border-pink-500",
};

type Props = {
  step: ScheduledStep;
  checked: boolean;
  onToggle: () => void;
};

export function TimelineItem({ step, checked, onToggle }: Props) {
  const [notesOpen, setNotesOpen] = useState(false);

  const isPassive = step.stepType === "passive";
  const dotClass = checked
    ? "bg-gray-600 ring-gray-800"
    : (COLOR_DOT[step.dishColor] ?? "bg-gray-500 ring-gray-900");
  const badgeClass = COLOR_BADGE[step.dishColor] ?? "bg-gray-800 text-gray-400";
  const checkBorder = COLOR_BORDER[step.dishColor] ?? "border-gray-500 hover:bg-gray-500/20";
  const checkFilled = COLOR_FILLED[step.dishColor] ?? "bg-gray-500 border-gray-500";

  // Passive steps get a dashed border and slightly dimmer overall appearance
  const cardBorder = isPassive ? "border-dashed border-gray-600" : "border-gray-700";

  return (
    <div data-step className={`flex gap-4 items-start relative pb-6 last:pb-0 transition-opacity ${checked ? "opacity-50" : isPassive ? "opacity-80" : "opacity-100"}`}>
      {/* Timestamp */}
      <div className="w-16 shrink-0 text-right">
        <span className="text-gray-400 text-sm font-mono leading-none pt-0.5 block">
          {formatTime(step.startTime)}
        </span>
      </div>

      {/* Dot on spine */}
      <div className="relative shrink-0 flex flex-col items-center">
        <div className={`w-3 h-3 rounded-full ring-2 mt-0.5 z-10 transition-colors ${dotClass}`} />
        <div className="absolute top-4 bottom-0 left-1/2 -translate-x-1/2 w-px bg-gray-800 -z-0" />
      </div>

      {/* Card */}
      <div className={`flex-1 bg-gray-800 border ${cardBorder} rounded-xl px-4 py-3 min-w-0`}>
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${badgeClass}`}>
            {step.dishName}
          </span>
          <span className="text-gray-500 text-xs">
            {step.durationMinutes} min
            {step.estimated && <span className="text-amber-600 ml-1">(est.)</span>}
          </span>
          {isPassive && (
            <span className="text-xs text-gray-600 italic">passive</span>
          )}
        </div>
        <p className={`text-sm leading-snug transition-colors ${checked ? "text-gray-500 line-through" : isPassive ? "text-gray-400" : "text-white"}`}>
          {step.description}
        </p>
        <p className="text-gray-600 text-xs mt-1">
          {formatTime(step.startTime)} → {formatTime(step.endTime)}
        </p>
        {/* Notes toggle */}
        {step.notes && (
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setNotesOpen((o) => !o)}
              className="text-xs text-gray-500 hover:text-amber-400 transition-colors flex items-center gap-1"
            >
              <span>{notesOpen ? "▾" : "▸"}</span>
              <span>Note</span>
            </button>
            {notesOpen && (
              <p className="mt-1 text-xs text-gray-400 italic leading-relaxed border-l-2 border-gray-700 pl-2">
                {step.notes}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Check-off button */}
      <button
        onClick={() => {
          if (!checked) navigator.vibrate?.(50);
          onToggle();
        }}
        aria-label={checked ? "Mark incomplete" : "Mark complete"}
        className={`no-print shrink-0 mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
          checked ? checkFilled : checkBorder
        }`}
      >
        {checked && (
          <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none">
            <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
    </div>
  );
}
