import type { DinnerPlan, ScheduledStep } from "./types";

/**
 * Takes a DinnerPlan and works backwards from dinnerTime to assign a
 * start/end time to every step across all dishes.
 * Returns a flat array sorted by startTime ascending (earliest first).
 */
export function calculateTimeline(plan: DinnerPlan): ScheduledStep[] {
  if (!plan.dinnerTime || plan.dishes.length === 0) return [];

  const [hours, minutes] = plan.dinnerTime.split(":").map(Number);

  // Build a dinner Date using today's date as the base
  const dinnerDate = new Date();
  dinnerDate.setHours(hours, minutes, 0, 0);

  const allSteps: ScheduledStep[] = [];

  for (const dish of plan.dishes) {
    if (dish.steps.length === 0) continue;

    // If the dish has a buffer, it finishes early (e.g. to allow resting time)
    const dishEndTime = dish.bufferMinutes && dish.bufferMinutes > 0
      ? new Date(dinnerDate.getTime() - dish.bufferMinutes * 60_000)
      : new Date(dinnerDate);

    let cursor = new Date(dishEndTime);

    const scheduledDishSteps: ScheduledStep[] = [];

    for (let i = dish.steps.length - 1; i >= 0; i--) {
      const step = dish.steps[i];
      const endTime = new Date(cursor);
      const startTime = new Date(cursor.getTime() - step.durationMinutes * 60_000);

      const startMinutesBeforeDinner = Math.round(
        (dinnerDate.getTime() - startTime.getTime()) / 60_000
      );

      scheduledDishSteps.unshift({
        ...step,
        dishColor: dish.color,
        startTime,
        endTime,
        startMinutesBeforeDinner,
      });

      cursor = startTime;
    }

    allSteps.push(...scheduledDishSteps);
  }

  // Sort the merged list by startTime ascending
  allSteps.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());

  return allSteps;
}

/** Format a Date as "h:mm AM/PM" */
export function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
