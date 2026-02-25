export const DISH_COLORS = [
  "red",
  "orange",
  "amber",
  "green",
  "teal",
  "blue",
  "violet",
  "pink",
] as const;

export type DishColor = (typeof DISH_COLORS)[number];

// A single cooking step within a dish
export type Step = {
  id: string;
  dishId: string;
  dishName: string;
  description: string;
  durationMinutes: number;
  /** true when the duration was guessed (not stated in the recipe) */
  estimated?: boolean;
  /** Optional freetext reminder shown under the step description */
  notes?: string;
  /** Active = hands-on; passive = oven/simmer/rest etc. Default “active” */
  stepType?: "active" | "passive";
};

// A dish — populated either from a recipe URL or manual entry
export type Dish = {
  id: string;
  name: string;
  color: DishColor;
  steps: Step[];
  /** Extra minutes subtracted from the schedule after the last step (e.g. resting time) */
  bufferMinutes?: number;
};

// The user's persisted plan
export type DinnerPlan = {
  dinnerTime: string; // "HH:MM" 24-hour format
  dishes: Dish[];
};

// A step enriched with calculated start/end times — never stored
export type ScheduledStep = Step & {
  dishColor: DishColor;
  startTime: Date;
  endTime: Date;
  startMinutesBeforeDinner: number;
};

export const EMPTY_PLAN: DinnerPlan = {
  dinnerTime: "",
  dishes: [],
};
