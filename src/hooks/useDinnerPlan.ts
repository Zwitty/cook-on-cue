"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { DinnerPlan, Dish, Step } from "@/lib/types";
import { EMPTY_PLAN, DISH_COLORS } from "@/lib/types";
import { savePlan, loadPlan, clearPlan } from "@/lib/storage";
import { readPlanHash, clearPlanHash, decodePlan } from "@/lib/planEncoding";

const MAX_HISTORY = 20;

function nextColor(dishes: Dish[]) {
  return DISH_COLORS[dishes.length % DISH_COLORS.length];
}

export function useDinnerPlan() {
  // Always start with the empty default — avoids SSR/hydration mismatch
  const [plan, setPlan] = useState<DinnerPlan>(EMPTY_PLAN);
  const [hydrated, setHydrated] = useState(false);

  // Undo/redo stacks — kept as refs to avoid triggering re-renders
  const pastRef = useRef<DinnerPlan[]>([]);
  const futureRef = useRef<DinnerPlan[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Hydrate from URL hash (shared link) or localStorage after first client mount
  useEffect(() => {
    async function hydrate() {
      const hashEncoded = readPlanHash();
      if (hashEncoded) {
        const shared = await decodePlan(hashEncoded);
        if (shared) {
          setPlan(shared);
          clearPlanHash(); // consume the hash so it doesn't persist in URL
          setHydrated(true);
          return;
        }
      }
      const saved = loadPlan();
      if (saved) setPlan(saved);
      setHydrated(true);
    }
    hydrate();
  }, []);

  // Auto-save whenever plan changes (after hydration to avoid overwriting with empty)
  useEffect(() => {
    if (!hydrated) return;
    savePlan(plan);
  }, [plan, hydrated]);

  // -------------------------------------------------------------------------
  // Internal: mutate + record history
  // -------------------------------------------------------------------------
  const mutate = useCallback((updater: (prev: DinnerPlan) => DinnerPlan) => {
    setPlan((prev) => {
      const next = updater(prev);
      pastRef.current = [...pastRef.current.slice(-MAX_HISTORY + 1), prev];
      futureRef.current = [];
      setCanUndo(true);
      setCanRedo(false);
      return next;
    });
  }, []);

  // -------------------------------------------------------------------------
  // Mutators
  // -------------------------------------------------------------------------

  const setDinnerTime = useCallback((time: string) => {
    mutate((prev) => ({ ...prev, dinnerTime: time }));
  }, [mutate]);

  const addDish = useCallback((name: string, steps: Omit<Step, "id" | "dishId" | "dishName">[], bufferMinutes?: number) => {
    mutate((prev) => {
      const id = crypto.randomUUID();
      const color = nextColor(prev.dishes);
      const newDish: Dish = {
        id,
        name,
        color,
        bufferMinutes: bufferMinutes && bufferMinutes > 0 ? bufferMinutes : undefined,
        steps: steps.map((s) => ({
          ...s,
          id: crypto.randomUUID(),
          dishId: id,
          dishName: name,
        })),
      };
      return { ...prev, dishes: [...prev.dishes, newDish] };
    });
  }, [mutate]);

  const updateDish = useCallback((updatedDish: Dish) => {
    mutate((prev) => ({
      ...prev,
      dishes: prev.dishes.map((d) => (d.id === updatedDish.id ? updatedDish : d)),
    }));
  }, [mutate]);

  const removeDish = useCallback((dishId: string) => {
    mutate((prev) => ({
      ...prev,
      dishes: prev.dishes.filter((d) => d.id !== dishId),
    }));
  }, [mutate]);

  const reset = useCallback(() => {
    clearPlan();
    pastRef.current = [];
    futureRef.current = [];
    setCanUndo(false);
    setCanRedo(false);
    setPlan(EMPTY_PLAN);
  }, []);

  // -------------------------------------------------------------------------
  // Undo / Redo
  // -------------------------------------------------------------------------
  const undo = useCallback(() => {
    if (pastRef.current.length === 0) return;
    setPlan((current) => {
      const previous = pastRef.current[pastRef.current.length - 1];
      pastRef.current = pastRef.current.slice(0, -1);
      futureRef.current = [current, ...futureRef.current].slice(0, MAX_HISTORY);
      setCanUndo(pastRef.current.length > 0);
      setCanRedo(true);
      return previous;
    });
  }, []);

  const redo = useCallback(() => {
    if (futureRef.current.length === 0) return;
    setPlan((current) => {
      const next = futureRef.current[0];
      futureRef.current = futureRef.current.slice(1);
      pastRef.current = [...pastRef.current, current].slice(-MAX_HISTORY);
      setCanRedo(futureRef.current.length > 0);
      setCanUndo(true);
      return next;
    });
  }, []);

  const loadSavedPlan = useCallback((savedPlan: DinnerPlan) => {
    mutate(() => savedPlan);
  }, [mutate]);

  return {
    plan,
    hydrated,
    setDinnerTime,
    addDish,
    updateDish,
    removeDish,
    reset,
    loadSavedPlan,
    undo,
    redo,
    canUndo,
    canRedo,
  };
}
