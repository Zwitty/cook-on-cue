"use client";

import { useEffect, useState } from "react";

type Props = {
  planStart: Date;
  planEnd: Date;
};

/**
 * A red "NOW" indicator line that updates every 30 seconds.
 * The parent Timeline must be `relative` positioned.
 * This component calculates its vertical offset as a % of the plan window.
 */
export function NowIndicator({ planStart, planEnd }: Props) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const totalMs = planEnd.getTime() - planStart.getTime();
  const elapsedMs = now.getTime() - planStart.getTime();

  // Only show if we're within the plan window
  if (elapsedMs < 0 || elapsedMs > totalMs) return null;

  const pct = (elapsedMs / totalMs) * 100;

  return (
    <div
      className="absolute left-0 right-0 flex items-center gap-2 z-10 pointer-events-none"
      style={{ top: `${pct}%` }}
    >
      <div className="w-2 h-2 rounded-full bg-red-500 shrink-0 -ml-1" />
      <div className="flex-1 border-t border-dashed border-red-500" />
      <span className="text-red-500 text-xs font-semibold shrink-0">NOW</span>
    </div>
  );
}
