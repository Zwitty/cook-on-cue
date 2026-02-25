"use client";

import { useState, useEffect } from "react";
import type { DinnerPlan } from "@/lib/types";
import {
  type SavedPlan,
  loadSavedPlans,
  upsertSavedPlan,
  deleteSavedPlan,
} from "@/lib/storage";

type Props = {
  /** The current active plan — used for the "Save" action */
  currentPlan: DinnerPlan;
  /** Called when the user wants to load a saved plan */
  onLoad: (plan: DinnerPlan) => void;
  onClose: () => void;
};

function formatDate(ms: number) {
  return new Date(ms).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function planLabel(plan: DinnerPlan) {
  if (!plan.dishes.length) return "Empty plan";
  return plan.dishes.map((d) => d.name).join(", ");
}

export function PlanPicker({ currentPlan, onLoad, onClose }: Props) {
  const [savedPlans, setSavedPlans] = useState<SavedPlan[]>([]);
  const [saveName, setSaveName] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    setSavedPlans(loadSavedPlans());
    // Pre-fill save name from current dishes
    setSaveName(planLabel(currentPlan));
  }, [currentPlan]);

  function handleSave() {
    if (!saveName.trim()) {
      setSaveError("Enter a name for this plan.");
      return;
    }
    const entry: SavedPlan = {
      id: crypto.randomUUID(),
      name: saveName.trim(),
      savedAt: Date.now(),
      plan: currentPlan,
    };
    upsertSavedPlan(entry);
    setSavedPlans(loadSavedPlans());
    setSaveName("");
    setSaveError("");
  }

  function handleDelete(id: string) {
    deleteSavedPlan(id);
    setSavedPlans(loadSavedPlans());
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-end justify-center sm:items-center"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-gray-900 border border-gray-700 rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[80dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800 shrink-0">
          <h2 className="font-semibold text-white">Saved Plans</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-300 transition-colors text-xl leading-none"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {/* Save current plan */}
        <div className="px-5 py-4 border-b border-gray-800 shrink-0">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Save current plan</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={saveName}
              onChange={(e) => { setSaveName(e.target.value); setSaveError(""); }}
              placeholder="Plan name…"
              className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder-gray-600"
            />
            <button
              onClick={handleSave}
              className="bg-orange-500 hover:bg-orange-400 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors shrink-0"
            >
              Save
            </button>
          </div>
          {saveError && <p className="text-xs text-red-400 mt-1">{saveError}</p>}
        </div>

        {/* Saved plans list */}
        <div className="overflow-y-auto flex-1 px-5 py-3 space-y-2">
          {savedPlans.length === 0 ? (
            <p className="text-sm text-gray-600 text-center py-6">No saved plans yet.</p>
          ) : (
            savedPlans.map((entry) => (
              <div
                key={entry.id}
                className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 flex items-start gap-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{entry.name}</p>
                  <p className="text-xs text-gray-500">
                    {formatDate(entry.savedAt)} · {entry.plan.dishes.length} dish{entry.plan.dishes.length !== 1 ? "es" : ""}
                    {entry.plan.dinnerTime ? ` · dinner ${entry.plan.dinnerTime}` : ""}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => { onLoad(entry.plan); onClose(); }}
                    className="text-xs text-orange-400 hover:text-orange-300 transition-colors"
                  >
                    Load
                  </button>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="text-xs text-gray-600 hover:text-red-400 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
