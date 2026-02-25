"use client";

import type { ScheduledStep } from "@/lib/types";
import { formatTime } from "@/lib/timelineCalculator";
import { TimelineItem } from "./TimelineItem";
import { NowIndicator } from "./NowIndicator";

type Props = {
  steps: ScheduledStep[];
  dinnerTime: string; // "HH:MM"
  checkedIds: Set<string>;
  onToggle: (id: string) => void;
};

export function Timeline({ steps, dinnerTime, checkedIds, onToggle }: Props) {
  if (steps.length === 0) {
    return (
      <div className="text-center py-20 text-gray-600">
        <p>No steps to display.</p>
      </div>
    );
  }

  const planStart = steps[0].startTime;
  const [h, m] = dinnerTime.split(":").map(Number);
  const planEnd = new Date();
  planEnd.setHours(h, m, 0, 0);

  return (
    <div className="relative pl-2">
      {/* Now indicator — positioned relative to this container */}
      <NowIndicator planStart={planStart} planEnd={planEnd} />

      {/* Steps */}
      {steps.map((step) => (
        <TimelineItem
          key={`${step.id}-${step.startTime.getTime()}`}
          step={step}
          checked={checkedIds.has(step.id)}
          onToggle={() => onToggle(step.id)}
        />
      ))}

      {/* Dinner marker */}
      <div className="flex gap-4 items-center mt-2">
        <div className="w-16 shrink-0 text-right">
          <span className="text-orange-400 text-sm font-mono font-semibold">
            {formatTime(planEnd)}
          </span>
        </div>
        <div className="w-4 h-4 rounded-full bg-orange-500 ring-2 ring-orange-900 shrink-0" />
        <div className="flex-1 bg-orange-950 border border-orange-800 rounded-xl px-4 py-3">
          <span className="text-orange-300 font-semibold">Dinner</span>
        </div>
      </div>
    </div>
  );
}
