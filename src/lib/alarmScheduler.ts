import type { ScheduledStep } from "./types";

export type PendingAlarm = {
  step: ScheduledStep;
  /** milliseconds from `now` until the step starts — always > 0 */
  delayMs: number;
};

/**
 * Pure function: given a list of scheduled steps and a reference timestamp,
 * returns only the steps that haven't started yet, each paired with the
 * delay in milliseconds before they should fire.
 *
 * Any step whose startTime is in the past (or exactly now) is excluded.
 */
export function getStepsToArm(steps: ScheduledStep[], now: number): PendingAlarm[] {
  return steps
    .filter((s) => s.startTime.getTime() > now)
    .map((s) => ({ step: s, delayMs: s.startTime.getTime() - now }));
}

/**
 * Build the title string for a browser notification for a given step.
 */
export function buildNotificationTitle(step: ScheduledStep): string {
  return `Start now: ${step.description}`;
}

/**
 * Build the body string for a browser notification for a given step.
 */
export function buildNotificationBody(step: ScheduledStep): string {
  return `${step.dishName} — ${step.durationMinutes} min`;
}
