"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDinnerPlan } from "@/hooks/useDinnerPlan";
import { DinnerTimePicker } from "@/components/setup/DinnerTimePicker";
import { DishList } from "@/components/setup/DishList";
import { AddDishPanel } from "@/components/setup/AddDishPanel";
import type { StepDraft } from "@/components/setup/StepEditor";
import { encodePlan, writePlanHash } from "@/lib/planEncoding";
import { PlanPicker } from "@/components/setup/PlanPicker";

type WizardStep = "time" | "dishes";

export default function SetupPage() {
  const router = useRouter();
  const { plan, hydrated, setDinnerTime, addDish, removeDish, reset, loadSavedPlan, undo, redo, canUndo, canRedo } = useDinnerPlan();
  const [wizardStep, setWizardStep] = useState<WizardStep>("time");
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [showPlanPicker, setShowPlanPicker] = useState(false);

  // Keyboard undo/redo (Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!e.ctrlKey && !e.metaKey) return;
      if (e.key === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      if ((e.key === "y") || (e.key === "z" && e.shiftKey)) { e.preventDefault(); redo(); }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  // Avoid rendering stale defaults before localStorage hydration
  if (!hydrated) return null;

  function handleTimeConfirm() {
    if (plan.dinnerTime) setWizardStep("dishes");
  }

  function handleAddDish(name: string, steps: StepDraft[], bufferMinutes?: number) {
    addDish(name, steps, bufferMinutes);
  }

  async function handleShare() {
    const encoded = await encodePlan(plan);
    writePlanHash(encoded);
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // clipboard not available — the hash is still written to the URL bar
    }
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  }

  function formatDinnerTime(t: string) {
    if (!t) return "";
    const [h, m] = t.split(":").map(Number);
    const d = new Date();
    d.setHours(h, m);
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  // ----------------------------------------------------------------
  // Phase 1 — pick a dinner time
  // ----------------------------------------------------------------
  if (wizardStep === "time") {
    return (
      <DinnerTimePicker
        value={plan.dinnerTime}
        onChange={setDinnerTime}
        onConfirm={handleTimeConfirm}
      />
    );
  }

  // ----------------------------------------------------------------
  // Phase 2 — add dishes
  // ----------------------------------------------------------------
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-gray-950/90 backdrop-blur border-b border-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <div className="text-xs text-gray-500 uppercase tracking-wider">Dinner at</div>
            <div className="font-semibold text-orange-400">
              {formatDinnerTime(plan.dinnerTime)}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowPlanPicker(true)}
            className="text-sm text-gray-500 hover:text-gray-300 transition-colors"
            title="Open saved plans"
          >
            Plans
          </button>
          {canUndo && (
            <button
              onClick={undo}
              className="text-sm text-gray-500 hover:text-gray-300 transition-colors"
              title="Undo (Ctrl+Z)"
            >
              Undo
            </button>
          )}
          {canRedo && (
            <button
              onClick={redo}
              className="text-sm text-gray-500 hover:text-gray-300 transition-colors"
              title="Redo (Ctrl+Y)"
            >
              Redo
            </button>
          )}
          <button
            onClick={() => setWizardStep("time")}
            className="text-sm text-gray-500 hover:text-gray-300 transition-colors"
          >
            Change time
          </button>
          <button
            onClick={() => { reset(); setWizardStep("time"); }}
            className="text-sm text-gray-500 hover:text-red-400 transition-colors"
          >
            Reset
          </button>
        </div>
      </header>

      {/* Body */}
      <main className="max-w-lg mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">What are we cooking?</h2>
          <div className="flex items-center gap-2">
            {plan.dishes.length > 0 && (
              <button
                onClick={handleShare}
                className="text-sm text-gray-400 hover:text-orange-300 transition-colors border border-gray-700 hover:border-orange-500 px-3 py-2 rounded-xl"
                title="Copy shareable link"
              >
                {shareCopied ? "Copied!" : "Share"}
              </button>
            )}
            <button
              onClick={() => setShowAddPanel(true)}
              className="bg-orange-500 hover:bg-orange-400 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
            >
              + Add Dish
            </button>
          </div>
        </div>

        <DishList dishes={plan.dishes} onRemove={removeDish} />

        {plan.dishes.length > 0 && (
          <div className="mt-8">
            <button
              onClick={() => router.push("/timeline")}
              className="w-full bg-orange-500 hover:bg-orange-400 text-white font-semibold py-4 rounded-xl text-lg transition-colors"
            >
              Let's Cook →
            </button>
          </div>
        )}
      </main>

      {showAddPanel && (
        <AddDishPanel
          onAdd={handleAddDish}
          onClose={() => setShowAddPanel(false)}
        />
      )}

      {showPlanPicker && (
        <PlanPicker
          currentPlan={plan}
          onLoad={(p) => { loadSavedPlan(p); setWizardStep("dishes"); }}
          onClose={() => setShowPlanPicker(false)}
        />
      )}
    </div>
  );
}
