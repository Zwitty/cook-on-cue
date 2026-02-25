"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useDinnerPlan } from "@/hooks/useDinnerPlan";
import { calculateTimeline } from "@/lib/timelineCalculator";
import { CookStep } from "@/components/cook/CookStep";
import { UpNextCard } from "@/components/cook/UpNextCard";
import { loadCheckedSteps, saveCheckedSteps } from "@/lib/storage";

export default function CookPage() {
  const { plan, hydrated } = useDinnerPlan();
  const [wakeLockActive, setWakeLockActive] = useState(false);

  // Step-based tracking — index driven by user tapping Done/Skip
  const [currentIndex, setCurrentIndex] = useState(0);
  const [indexInitialized, setIndexInitialized] = useState(false);
  const stepStartedAtRef = useRef<number>(Date.now());

  // Cumulative offset: sum of (actual - scheduled) ms for completed steps.
  // Positive = behind, negative = ahead.
  const [cumulativeOffsetMs, setCumulativeOffsetMs] = useState(0);

  // 1-second ticker for elapsed display
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Wake Lock — keep screen on; re-request on tab focus
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;

    async function request() {
      try {
        sentinel = await navigator.wakeLock.request("screen");
        sentinel!.addEventListener("release", () => setWakeLockActive(false));
        setWakeLockActive(true);
      } catch {
        setWakeLockActive(false);
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") request();
    }

    request();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      sentinel?.release().catch(() => {});
    };
  }, []);

  // ── Derive steps (always before any early return) ──────────────────────────
  const hasPlan = hydrated && !!plan.dinnerTime && plan.dishes.length > 0;
  const steps = hasPlan ? calculateTimeline(plan) : [];

  // Initialise currentIndex from persisted checked steps (once plan is ready)
  useEffect(() => {
    if (!hasPlan || indexInitialized) return;
    const checked = loadCheckedSteps();
    const firstUnchecked = steps.findIndex((s) => !checked.has(s.id));
    const startIdx = firstUnchecked === -1 ? steps.length : firstUnchecked;
    setCurrentIndex(startIdx);
    stepStartedAtRef.current = Date.now();
    setIndexInitialized(true);
  }, [hasPlan, indexInitialized, steps]);

  const allDone = steps.length > 0 && currentIndex >= steps.length;
  const currentStep = steps[currentIndex] ?? null;
  const nextStep = steps[currentIndex + 1] ?? null;
  const doneSteps = steps.slice(0, currentIndex);

  const elapsedSeconds = Math.floor((now - stepStartedAtRef.current) / 1000);

  // Offset summary for header — only from completed steps
  const offsetSeconds = Math.round(cumulativeOffsetMs / 1000);

  function advance(countOffset: boolean) {
    if (!currentStep) return;
    // Persist as checked
    const checked = loadCheckedSteps();
    checked.add(currentStep.id);
    saveCheckedSteps(checked);

    if (countOffset) {
      const actualMs = Date.now() - stepStartedAtRef.current;
      const scheduledMs = currentStep.durationMinutes * 60_000;
      setCumulativeOffsetMs((o) => o + (actualMs - scheduledMs));
    }

    stepStartedAtRef.current = Date.now();
    setCurrentIndex((i) => i + 1);
  }

  // ── Guard renders ──────────────────────────────────────────────────────────
  if (!hydrated) return null;

  if (!hasPlan) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center text-center px-4">
        <div>
          <p className="text-gray-400 mb-6">
            No plan found. Start by setting a dinner time.
          </p>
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

  // ── All done ────────────────────────────────────────────────────────────────
  if (allDone) {
    const totalOffsetMin = Math.round(Math.abs(cumulativeOffsetMs) / 60_000);
    const ahead = cumulativeOffsetMs < 0;
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center text-center px-4 gap-4">
          <h1 className="text-2xl font-bold text-white">Dinner should be ready!</h1>
        {totalOffsetMin > 0 ? (
          <p className={`text-sm ${ahead ? "text-green-400" : "text-amber-400"}`}>
            Finished {totalOffsetMin} min {ahead ? "ahead of" : "behind"} schedule
          </p>
        ) : (
          <p className="text-sm text-green-400">Right on time!</p>
        )}
        <Link
          href="/timeline"
          className="mt-4 text-sm text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 px-4 py-2 rounded-xl transition-colors"
        >
          ← Back to Timeline
        </Link>
      </div>
    );
  }

  // ── Active cooking ──────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Header
        wakeLockActive={wakeLockActive}
        stepNumber={currentIndex + 1}
        totalSteps={steps.length}
        offsetSeconds={offsetSeconds}
      />

      <main className="flex-1 max-w-lg mx-auto w-full px-4 py-6 flex flex-col gap-4">
        {/* Done steps (most recent last, max 3 visible) */}
        {doneSteps.length > 0 && (
          <div className="flex flex-col gap-1.5 opacity-40">
            {doneSteps.slice(-3).map((s) => (
              <div
                key={s.id}
                className="bg-gray-900 rounded-lg px-3 py-2 flex items-center gap-3 text-sm text-gray-500"
              >
                <svg viewBox="0 0 12 12" fill="none" className="w-3 h-3 text-gray-600 shrink-0">
                  <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span className="truncate">{s.description}</span>
                <span className="ml-auto shrink-0 text-gray-600 text-xs">{s.durationMinutes} min</span>
              </div>
            ))}
            {doneSteps.length > 3 && (
              <p className="text-xs text-gray-600 text-center">
                +{doneSteps.length - 3} more completed
              </p>
            )}
          </div>
        )}

        {/* Current step */}
        {currentStep && (
          <CookStep
            step={currentStep}
            elapsedSeconds={elapsedSeconds}
            onDone={() => advance(true)}
            onSkip={() => advance(false)}
            isLastStep={currentIndex === steps.length - 1}
          />
        )}

        {/* Up next */}
        {nextStep && (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs text-gray-600 uppercase tracking-wider px-1">Up next</p>
            <UpNextCard step={nextStep} />
          </div>
        )}

        {/* Remaining count */}
        {steps.length - currentIndex - 1 > 1 && (
          <p className="text-center text-xs text-gray-600">
            {steps.length - currentIndex - 2} more step
            {steps.length - currentIndex - 2 !== 1 ? "s" : ""} after that
          </p>
        )}
      </main>
    </div>
  );
}

// ── Header ─────────────────────────────────────────────────────────────────────

type HeaderProps = {
  wakeLockActive: boolean;
  stepNumber: number;
  totalSteps: number;
  offsetSeconds: number;
};

function Header({ wakeLockActive, stepNumber, totalSteps, offsetSeconds }: HeaderProps) {
  const absMin = Math.floor(Math.abs(offsetSeconds) / 60);
  const absSec = Math.abs(offsetSeconds) % 60;
  const ahead = offsetSeconds < 0;
  const showOffset = Math.abs(offsetSeconds) >= 30; // only show once there's a meaningful delta

  return (
    <header className="sticky top-0 z-20 bg-gray-950/90 backdrop-blur border-b border-gray-800 px-4 py-3 flex items-center justify-between">
      <Link
        href="/timeline"
        className="text-gray-400 hover:text-white transition-colors text-sm flex items-center gap-1"
      >
        ← Timeline
      </Link>

      <div className="flex flex-col items-center gap-0.5">
        <span className="text-xs font-semibold tracking-wider text-orange-400 uppercase">
          Cook Mode
        </span>
        <span className="text-xs text-gray-500">
          Step {stepNumber} of {totalSteps}
        </span>
        {showOffset && (
          <span className={`text-[10px] font-medium ${ahead ? "text-green-400" : "text-amber-400"}`}>
            {absMin > 0 ? `${absMin}m ` : ""}{absSec}s {ahead ? "ahead" : "behind"}
          </span>
        )}
      </div>

      {"wakeLock" in navigator ? (
        <span
          title={wakeLockActive ? "Screen staying awake" : "Screen may sleep"}
          className={`text-xs ${wakeLockActive ? "text-green-500" : "text-gray-600"}`}
        >
          <span className={`inline-block w-2 h-2 rounded-full ${wakeLockActive ? "bg-green-500" : "bg-gray-600"}`} />
        </span>
      ) : (
        <span className="w-6" />
      )}
    </header>
  );
}

