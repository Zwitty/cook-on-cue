"use client";

import { useState, useRef } from "react";
import { StepEditor, type StepDraft } from "./StepEditor";

type Props = {
  onAdd: (name: string, steps: StepDraft[], bufferMinutes?: number) => void;
  onClose: () => void;
};

type Tab = "url" | "manual";

function emptyStep(): StepDraft {
  return { description: "", durationMinutes: 5 };
}

export function AddDishPanel({ onAdd, onClose }: Props) {
  const [tab, setTab] = useState<Tab>("url");

  // URL tab state
  const [url, setUrl] = useState("");
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [fetchedName, setFetchedName] = useState("");
  const [fetchedSteps, setFetchedSteps] = useState<StepDraft[]>([]);
  const [fetched, setFetched] = useState(false);

  // Manual tab state
  const [manualName, setManualName] = useState("");
  const [manualSteps, setManualSteps] = useState<StepDraft[]>([emptyStep()]);

  // Shared: buffer time
  const [bufferMinutes, setBufferMinutes] = useState(0);

  // Drag-to-reorder tracking
  const dragIndexRef = useRef<number | null>(null);

  // -------------------------------------------------------------------------
  // Step reorder helper
  // -------------------------------------------------------------------------
  function reorder<T>(arr: T[], from: number, to: number): T[] {
    const copy = [...arr];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    return copy;
  }

  function makeDragHandleProps(
    index: number,
    setSteps: React.Dispatch<React.SetStateAction<StepDraft[]>>
  ): React.HTMLAttributes<HTMLSpanElement> {
    return {
      draggable: true,
      onDragStart: () => { dragIndexRef.current = index; },
      onDragOver: (e) => { e.preventDefault(); },
      onDrop: (e) => {
        e.preventDefault();
        if (dragIndexRef.current !== null && dragIndexRef.current !== index) {
          setSteps((s) => reorder(s, dragIndexRef.current!, index));
        }
        dragIndexRef.current = null;
      },
    };
  }

  // -------------------------------------------------------------------------
  // URL fetch
  // -------------------------------------------------------------------------
  async function handleFetch() {
    setFetchError("");
    setFetched(false);
    setFetching(true);
    try {
      const res = await fetch(`/api/recipe?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      if (!res.ok) {
        setFetchError(data.error ?? "Failed to fetch recipe.");
      } else {
        setFetchedName(data.name);
        setFetchedSteps(data.steps);
        setFetched(true);
      }
    } catch {
      setFetchError("Network error — check the URL and try again.");
    } finally {
      setFetching(false);
    }
  }

  // -------------------------------------------------------------------------
  // Shared step list mutations (used by both tabs via 'activeSteps' alias)
  // -------------------------------------------------------------------------
  function updateStep(steps: StepDraft[], index: number, updated: StepDraft): StepDraft[] {
    return steps.map((s, i) => (i === index ? updated : s));
  }
  function deleteStep(steps: StepDraft[], index: number): StepDraft[] {
    return steps.filter((_, i) => i !== index);
  }

  // -------------------------------------------------------------------------
  // Confirm
  // -------------------------------------------------------------------------
  function handleConfirm() {
    const buf = bufferMinutes > 0 ? bufferMinutes : undefined;
    if (tab === "url" && fetched) {
      if (!fetchedName.trim() || fetchedSteps.length === 0) return;
      onAdd(fetchedName.trim(), fetchedSteps, buf);
    } else if (tab === "manual") {
      if (!manualName.trim() || manualSteps.length === 0) return;
      onAdd(manualName.trim(), manualSteps, buf);
    }
    onClose();
  }

  const canConfirm =
    (tab === "url" && fetched && fetchedName.trim().length > 0 && fetchedSteps.length > 0) ||
    (tab === "manual" && manualName.trim().length > 0 && manualSteps.some((s) => s.description.trim()));

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <div className="fixed inset-0 bg-black/70 flex items-end sm:items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
          <h2 className="text-lg font-semibold text-white">Add a Dish</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-white text-2xl leading-none transition-colors"
          >
            ×
          </button>
        </div>

        {/* Tab toggle */}
        <div className="flex mx-6 mb-4 bg-gray-800 rounded-xl p-1 shrink-0">
          {(["url", "manual"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === t ? "bg-gray-700 text-white" : "text-gray-500 hover:text-gray-300"
              }`}
            >
              {t === "url" ? "Paste a URL" : "Add Manually"}
            </button>
          ))}
        </div>

        {/* Body — scrollable */}
        <div className="flex-1 overflow-y-auto px-6 pb-2 min-h-0">
          {/* ---------------------------------------------------------------- */}
          {/* URL TAB                                                           */}
          {/* ---------------------------------------------------------------- */}
          {tab === "url" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => { setUrl(e.target.value); setFetched(false); setFetchError(""); }}
                  placeholder="https://www.allrecipes.com/recipe/…"
                  className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-orange-500 placeholder-gray-600"
                />
                <button
                  onClick={handleFetch}
                  disabled={!url.trim() || fetching}
                  className="bg-orange-500 hover:bg-orange-400 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-semibold px-4 rounded-xl transition-colors shrink-0"
                >
                  {fetching ? "…" : "Fetch"}
                </button>
              </div>

              {fetchError && (
                <p className="text-red-400 text-sm">{fetchError}</p>
              )}

              {fetched && (
                <div className="space-y-3">
                  {fetchedSteps.some((s) => s.estimated) && (
                    <div className="flex items-start gap-2 bg-amber-950/50 border border-amber-800 rounded-xl px-3 py-2.5 text-amber-300 text-xs">
                      <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 shrink-0 text-amber-400">
                        <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                      </svg>
                      <span>
                        Some durations were <strong>estimated</strong> — the recipe didn't include timings for every step.
                        Duration inputs marked <span className="text-amber-400 font-semibold">est.</span> are guesses; please update them before adding.
                      </span>
                    </div>
                  )}
                  <div>
                    <label className="text-xs text-gray-500 uppercase tracking-wider mb-1 block">
                      Dish name
                    </label>
                    <input
                      value={fetchedName}
                      onChange={(e) => setFetchedName(e.target.value)}
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 uppercase tracking-wider mb-2 block">
                      Steps — edit durations as needed
                    </label>
                    <div className="space-y-2">
                      {fetchedSteps.map((step, i) => (
                        <StepEditor
                          key={i}
                          step={step}
                          index={i}
                          onChange={(idx, u) => setFetchedSteps((s) => updateStep(s, idx, u))}
                          onDelete={(idx) => setFetchedSteps((s) => deleteStep(s, idx))}
                          dragHandleProps={makeDragHandleProps(i, setFetchedSteps)}
                        />
                      ))}
                    </div>
                    <button
                      onClick={() => setFetchedSteps((s) => [...s, emptyStep()])}
                      className="mt-3 text-sm text-orange-400 hover:text-orange-300 transition-colors"
                    >
                      + Add step
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ---------------------------------------------------------------- */}
          {/* MANUAL TAB                                                        */}
          {/* ---------------------------------------------------------------- */}
          {tab === "manual" && (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider mb-1 block">
                  Dish name
                </label>
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="e.g. Roast chicken"
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-orange-500 placeholder-gray-600"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider mb-2 block">
                  Steps
                </label>
                <div className="space-y-2">
                  {manualSteps.map((step, i) => (
                    <StepEditor
                      key={i}
                      step={step}
                      index={i}
                      onChange={(idx, u) => setManualSteps((s) => updateStep(s, idx, u))}
                      onDelete={(idx) =>
                        setManualSteps((s) => deleteStep(s, idx).length ? deleteStep(s, idx) : s)
                      }
                      dragHandleProps={makeDragHandleProps(i, setManualSteps)}
                    />
                  ))}
                </div>
                <button
                  onClick={() => setManualSteps((s) => [...s, emptyStep()])}
                  className="mt-3 text-sm text-orange-400 hover:text-orange-300 transition-colors"
                >
                  + Add step
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Buffer time — shared between both tabs */}
        <div className="px-6 pb-4 shrink-0">
          <label className="text-xs text-gray-500 uppercase tracking-wider mb-1 block">
            Buffer time after dish finishes
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={120}
              step={5}
              value={bufferMinutes || ""}
              placeholder="0"
              onChange={(e) => setBufferMinutes(Math.max(0, parseInt(e.target.value) || 0))}
              className="w-20 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white text-center focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder-gray-600"
            />
            <span className="text-sm text-gray-500">min (e.g. resting time, 0 = none)</span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 shrink-0 border-t border-gray-800">
          <button
            onClick={handleConfirm}
            disabled={!canConfirm}
            className="w-full bg-orange-500 hover:bg-orange-400 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors"
          >
            Add to plan
          </button>
        </div>
      </div>
    </div>
  );
}
