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

/** Keys of the bundled food photos (see components/nutrition/FoodImage). */
export type FoodImageKey =
  | "bhindi"
  | "biryani"
  | "chai"
  | "chana"
  | "daal-chawal"
  | "dahi"
  | "dalia"
  | "fish"
  | "fruit-chaat"
  | "karahi"
  | "omelette"
  | "palak-paneer"
  | "paratha"
  | "pulao"
  | "roti"
  | "salad";

/** A food that can be searched for and added to a meal. */
export interface CatalogFood {
  id: string;
  name: string;
  /** Human-readable portion, e.g. "1 medium" or "1 plate". */
  serving: string;
  /** Per serving. */
  macros: Macros;
  image: FoodImageKey;
}

/** A catalogue food inside a logged meal, with how many servings were eaten. */
export interface FoodItem extends CatalogFood {
  quantity: number;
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

/** What the user submits to create or change a meal. */
export interface MealDraft {
  type: MealType;
  /** Local date key, YYYY-MM-DD. */
  date: string;
  items: FoodItem[];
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
