"use client";

import { useState } from "react";
import type { Dish } from "@/lib/types";

const COLOR_BG: Record<string, string> = {
  red: "bg-red-500",
  orange: "bg-orange-500",
  amber: "bg-amber-500",
  green: "bg-green-500",
  teal: "bg-teal-500",
  blue: "bg-blue-500",
  violet: "bg-violet-500",
  pink: "bg-pink-500",
};

type Props = {
  dishes: Dish[];
  onRemove: (dishId: string) => void;
};

function DishCard({ dish, onRemove }: { dish: Dish; onRemove: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const dot = COLOR_BG[dish.color] ?? "bg-gray-500";
  const totalMinutes = dish.steps.reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
      <div
        className="flex items-center gap-3 px-4 py-3 cursor-pointer select-none"
        onClick={() => setExpanded((e) => !e)}
      >
        <span className={`w-3 h-3 rounded-full shrink-0 ${dot}`} />
        <span className="font-medium text-white flex-1 truncate">{dish.name}</span>
        <span className="text-gray-500 text-xs shrink-0">
          {dish.steps.length} step{dish.steps.length !== 1 ? "s" : ""} · {totalMinutes} min
          {dish.bufferMinutes && dish.bufferMinutes > 0 ? (
            <span className="ml-1.5 text-orange-500/80">+{dish.bufferMinutes} min buffer</span>
          ) : null}
        </span>
        <span className="text-gray-600 text-xs">{expanded ? "▲" : "▼"}</span>
      </div>

      {expanded && (
        <div className="border-t border-gray-700 px-4 py-3 space-y-1">
          {dish.steps.map((step, i) => (
            <div key={step.id} className="flex gap-2 text-sm">
              <span className="text-gray-600 w-5 text-right shrink-0">{i + 1}.</span>
              <span className="text-gray-300 flex-1">{step.description}</span>
              <span className="text-gray-500 shrink-0">{step.durationMinutes} min</span>
            </div>
          ))}
          <div className="pt-2 flex justify-end">
            <button
              onClick={(e) => { e.stopPropagation(); onRemove(); }}
              className="text-xs text-red-500 hover:text-red-400 transition-colors"
            >
              Remove dish
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function DishList({ dishes, onRemove }: Props) {
  if (dishes.length === 0) {
    return (
      <div className="text-center py-10 text-gray-600">
        <p className="text-sm">No dishes yet — add one above</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {dishes.map((dish) => (
        <DishCard key={dish.id} dish={dish} onRemove={() => onRemove(dish.id)} />
      ))}
    </div>
  );
}
