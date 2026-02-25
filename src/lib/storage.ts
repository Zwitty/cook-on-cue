import type { DinnerPlan } from "./types";
import { EMPTY_PLAN } from "./types";

// ── Single active plan (legacy key, kept for continuity) ─────────────────────

const STORAGE_KEY = "dinner-plan";

export function savePlan(plan: DinnerPlan): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // Storage quota exceeded or private browsing — silently ignore
  }
}

export function loadPlan(): DinnerPlan | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DinnerPlan;
  } catch {
    return null;
  }
}

export function clearPlan(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

// ── Multiple saved plans ──────────────────────────────────────────────────────

export type SavedPlan = {
  id: string;
  name: string;
  savedAt: number; // unix ms
  plan: DinnerPlan;
};

const SAVED_PLANS_KEY = "dinner-plans-v2";

export function loadSavedPlans(): SavedPlan[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SAVED_PLANS_KEY);
    return raw ? (JSON.parse(raw) as SavedPlan[]) : [];
  } catch {
    return [];
  }
}

export function saveSavedPlans(plans: SavedPlan[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SAVED_PLANS_KEY, JSON.stringify(plans));
  } catch { /* ignore */ }
}

export function upsertSavedPlan(entry: SavedPlan): void {
  const plans = loadSavedPlans();
  const idx = plans.findIndex((p) => p.id === entry.id);
  if (idx >= 0) plans[idx] = entry;
  else plans.unshift(entry);
  saveSavedPlans(plans);
}

export function deleteSavedPlan(id: string): void {
  saveSavedPlans(loadSavedPlans().filter((p) => p.id !== id));
}

// ── Checked steps ────────────────────────────────────────────────────────────

const CHECKED_KEY = "dinner-checked-steps";

export function loadCheckedSteps(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(CHECKED_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

export function saveCheckedSteps(ids: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CHECKED_KEY, JSON.stringify([...ids]));
  } catch { /* ignore */ }
}

export { EMPTY_PLAN };

