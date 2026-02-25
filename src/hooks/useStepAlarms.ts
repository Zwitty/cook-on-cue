"use client";

import { useState, useEffect, useRef } from "react";
import type { ScheduledStep } from "@/lib/types";
import {
  getStepsToArm,
  buildNotificationTitle,
  buildNotificationBody,
} from "@/lib/alarmScheduler";

export type NotificationSupportStatus =
  | "unsupported" // browser has no Notification API
  | "default"     // user hasn't been asked yet
  | "granted"     // permission given
  | "denied";     // user blocked notifications

export type UseStepAlarmsReturn = {
  enabled: boolean;
  permission: NotificationSupportStatus;
  armedCount: number;
  /** Request permission (if needed) then arm alarms. No-ops if already enabled. */
  enable: () => Promise<void>;
  /** Disarm all pending alarms. */
  disable: () => void;
};

export function useStepAlarms(steps: ScheduledStep[]): UseStepAlarmsReturn {
  const [enabled, setEnabled] = useState(false);
  const [permission, setPermission] = useState<NotificationSupportStatus>(() => {
    if (typeof window === "undefined" || !window.Notification) return "unsupported";
    return window.Notification.permission as NotificationSupportStatus;
  });
  const [armedCount, setArmedCount] = useState(0);
  const timerIds = useRef<ReturnType<typeof setTimeout>[]>([]);

  function clearAllTimers() {
    timerIds.current.forEach(clearTimeout);
    timerIds.current = [];
    setArmedCount(0);
  }

  // Arm / disarm whenever enabled state or steps change
  useEffect(() => {
    clearAllTimers();
    if (!enabled || typeof window === "undefined") return;

    const pending = getStepsToArm(steps, Date.now());
    const ids: ReturnType<typeof setTimeout>[] = [];

    for (const { step, delayMs } of pending) {
      const id = setTimeout(() => {
        try {
          new Notification(buildNotificationTitle(step), {
            body: buildNotificationBody(step),
            tag: step.id, // deduplicates if re-armed
          });
        } catch {
          // Notification can throw in some browser/OS combos — swallow silently
        }
      }, delayMs);
      ids.push(id);
    }

    timerIds.current = ids;
    setArmedCount(ids.length);

    return clearAllTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, steps]);

  async function enable(): Promise<void> {
    if (typeof window === "undefined" || !window.Notification) {
      setPermission("unsupported");
      return;
    }

    // Already enabled — nothing to do
    if (enabled) return;

    let result: NotificationPermission = Notification.permission;

    // Only request if we haven't been granted/denied yet
    if (result === "default") {
      result = await Notification.requestPermission();
    }

    setPermission(result as NotificationSupportStatus);

    if (result === "granted") {
      setEnabled(true);
    }
  }

  function disable(): void {
    setEnabled(false);
    clearAllTimers();
  }

  return { enabled, permission, armedCount, enable, disable };
}
