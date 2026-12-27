export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export const MEAL_TYPES: readonly MealType[] = ["breakfast", "lunch", "dinner", "snack"];

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snacks",
};

export interface Macros {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface FoodItem {
  id: string;
  name: string;
  /** Human-readable portion, e.g. "1 medium" or "1 plate". */
  serving: string;
  macros: Macros;
}

/** How a meal got into the diary. */
export type MealSource = "manual" | "photo" | "voice" | "assistant";

export interface MealEntry {
  id: string;
  type: MealType;
  /** ISO timestamp. */
  loggedAt: string;
  items: FoodItem[];
  source: MealSource;
}

export interface DaySummary {
  /** Local date key, YYYY-MM-DD. */
  date: string;
  targets: Macros;
  meals: MealEntry[];
}

export type InsightTone = "positive" | "neutral" | "attention";

export interface Insight {
  id: string;
  tone: InsightTone;
  title: string;
  body: string;
}
