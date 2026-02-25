import { useState, useEffect } from "react";

export type CountdownResult = {
  /** Total seconds remaining (0 when expired) */
  totalSeconds: number;
  minutes: number;
  seconds: number;
  /** true once totalSeconds reaches 0 */
  expired: boolean;
};

/**
 * Counts down to a target Date, updating every second.
 * Returns `expired: true` immediately when `target` is null or in the past.
 */
export function useCountdown(target: Date | null): CountdownResult {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!target) return { totalSeconds: 0, minutes: 0, seconds: 0, expired: true };

  const totalSeconds = Math.max(0, Math.floor((target.getTime() - now) / 1000));
  return {
    totalSeconds,
    minutes: Math.floor(totalSeconds / 60),
    seconds: totalSeconds % 60,
    expired: totalSeconds === 0,
  };
}
