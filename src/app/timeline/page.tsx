"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useDinnerPlan } from "@/hooks/useDinnerPlan";
import { calculateTimeline } from "@/lib/timelineCalculator";
import { Timeline } from "@/components/timeline/Timeline";
import { useStepAlarms } from "@/hooks/useStepAlarms";
import { loadCheckedSteps, saveCheckedSteps } from "@/lib/storage";

export default function TimelinePage() {
  const { plan, hydrated } = useDinnerPlan();
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [checkedHydrated, setCheckedHydrated] = useState(false);

  // Hydrate checked state from localStorage after mount
  useEffect(() => {
    setCheckedIds(loadCheckedSteps());
    setCheckedHydrated(true);
  }, []);

  // Persist on every change
  useEffect(() => {
    if (!checkedHydrated) return;
    saveCheckedSteps(checkedIds);
  }, [checkedIds, checkedHydrated]);

  function toggleStep(id: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  // Compute steps unconditionally so hooks below are never conditional
  const planReady = hydrated && !!plan.dinnerTime && plan.dishes.length > 0;
  const steps = planReady ? calculateTimeline(plan) : [];
  const checkedCount = steps.filter((s) => checkedIds.has(s.id)).length;
  const alarms = useStepAlarms(steps);

  if (!hydrated) return null;

  if (!planReady) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center text-center px-4">
        <div>
          <p className="text-gray-400 mb-6">No plan found. Start by setting a dinner time.</p>
          <Link
            href="/"
            className="bg-orange-500 hover:bg-orange-400 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
          >
            ← Plan Dinner
          </Link>
        </div>
      </div>
    );
  }

  function formatDinnerTime(t: string) {
    const [h, m] = t.split(":").map(Number);
    const d = new Date();
    d.setHours(h, m);
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="no-print sticky top-0 z-20 bg-gray-950/90 backdrop-blur border-b border-gray-800 px-4 py-3 flex items-center justify-between">
        <Link
          href="/"
          className="text-gray-400 hover:text-white transition-colors text-sm flex items-center gap-1"
        >
          ← Edit Plan
        </Link>
        <div className="text-center">
          <div className="text-xs text-gray-500 uppercase tracking-wider">Dinner at</div>
          <div className="font-semibold text-orange-400">
            {formatDinnerTime(plan.dinnerTime)}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            title="Print timeline"
            className="text-gray-500 hover:text-white transition-colors"
            aria-label="Print"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M5 4v3H4a2 2 0 00-2 2v5a2 2 0 002 2h1v1a1 1 0 001 1h8a1 1 0 001-1v-1h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a1 1 0 00-1-1H6a1 1 0 00-1 1zm2 0h6v3H7V4zm-1 9a1 1 0 011-1h6a1 1 0 011 1v2H6v-2zm8-4a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd" />
            </svg>
          </button>
          <div className="flex flex-col items-end gap-0.5">
          <div className="text-xs text-gray-500">
            {checkedCount}/{steps.length} done
          </div>
          {alarms.permission !== "unsupported" && (
            <button
              onClick={() => alarms.enabled ? alarms.disable() : alarms.enable()}
              disabled={alarms.permission === "denied"}
              title={
                alarms.permission === "denied"
                  ? "Notifications blocked — allow them in your browser settings"
                  : alarms.enabled
                  ? `${alarms.armedCount} alarm${alarms.armedCount !== 1 ? "s" : ""} set — click to disarm`
                  : "Arm step alarms"
              }
              className={
                "text-base leading-none transition-opacity " +
                (alarms.permission === "denied"
                  ? "opacity-30 cursor-not-allowed"
                  : alarms.enabled
                  ? "opacity-100"
                  : "opacity-50 hover:opacity-80")
              }
              aria-label={alarms.enabled ? "Disarm step alarms" : "Arm step alarms"}
            >
              {/* Bell icon */}
              <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                {alarms.enabled && alarms.permission !== "denied" ? (
                  <path d="M10 2a6 6 0 00-6 6v2.586l-.707.707A1 1 0 004 13h12a1 1 0 00.707-1.707L16 10.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-2.83-2h5.66A3 3 0 0110 18z" />
                ) : (
                  <path fillRule="evenodd" d="M3.28 2.22a.75.75 0 00-1.06 1.06l14.5 14.5a.75.75 0 101.06-1.06l-1.745-1.745a10.029 10.029 0 003.3-4.38 1 1 0 000-.75A10 10 0 005.996 3.73L3.28 2.22zM10 18a3 3 0 01-2.83-2h5.66A3 3 0 0110 18z" clipRule="evenodd" />
                )}
              </svg>
              {alarms.enabled && alarms.armedCount > 0 && (
                <span className="ml-0.5 text-[10px] text-orange-400 align-top">{alarms.armedCount}</span>
              )}
            </button>
          )}
          </div>
        </div>
      </header>

      {/* Timeline */}
      <main className="max-w-lg mx-auto px-4 py-8 flex flex-col gap-8">
        {/* Print heading — visible only when printing */}
        <div className="hidden print:block">
          <h1 className="text-xl font-bold text-gray-900">Cook On Cue Plan</h1>
          <p className="text-sm text-gray-500">{formatDinnerTime(plan.dinnerTime)}</p>
        </div>
        <Timeline
          steps={steps}
          dinnerTime={plan.dinnerTime}
          checkedIds={checkedIds}
          onToggle={toggleStep}
        />

        {/* Cook mode CTA */}
        <div className="no-print flex justify-center pb-4">
          <Link
            href="/cook"
            className="bg-orange-500 hover:bg-orange-400 active:bg-orange-600 text-white font-semibold px-8 py-3 rounded-2xl transition-colors shadow-lg shadow-orange-900/30 flex items-center gap-2"
          >
            Start Cooking
          </Link>
        </div>
      </main>
    </div>
  );
}
