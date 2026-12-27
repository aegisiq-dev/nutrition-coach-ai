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

/** Calories and macros plus fibre, which is not known for every food. */
export interface Nutrients extends Macros {
  fiberG: number | null;
}

/** Keys of the bundled food photos (see components/nutrition/FoodImage). */
export const FOOD_IMAGE_KEYS = [
  "bhindi",
  "biryani",
  "chai",
  "chana",
  "daal-chawal",
  "dahi",
  "dalia",
  "fish",
  "fruit-chaat",
  "karahi",
  "omelette",
  "palak-paneer",
  "paratha",
  "pulao",
  "roti",
  "salad",
] as const;
export type FoodImageKey = (typeof FOOD_IMAGE_KEYS)[number];

export const FOOD_CATEGORIES = [
  "rice",
  "bread",
  "daal",
  "vegetables",
  "meat",
  "breakfast",
  "snacks",
  "desserts",
  "dairy_drinks",
  "fruits",
  "international",
] as const;
export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

export const FOOD_CATEGORY_LABELS: Record<FoodCategory, string> = {
  rice: "Rice & biryani",
  bread: "Roti, naan & paratha",
  daal: "Daal & legumes",
  vegetables: "Vegetables & curries",
  meat: "Chicken, meat & fish",
  breakfast: "Breakfast",
  snacks: "Snacks & chaat",
  desserts: "Desserts",
  dairy_drinks: "Dairy & drinks",
  fruits: "Fruits",
  international: "International",
};

/** A named portion and what it weighs, e.g. "1 plate" = 300 g. */
export interface Serving {
  label: string;
  grams: number;
}

/** A food from the shared catalog. */
export interface CatalogFood {
  id: string;
  name: string;
  altNames: string[];
  nameUrdu: string | null;
  nameRomanUrdu: string | null;
  category: FoodCategory | null;
  /** Nutrition in 100 g of the food. */
  per100g: Nutrients;
  /** Named servings; the first is the default. */
  servings: Serving[];
  image: FoodImageKey | null;
  dataSource: string;
  /** False for typical-recipe estimates, true for values taken from a cited source. */
  verified: boolean;
  vegetarian: boolean;
}

/** A food inside a meal: a copy of its per-100 g values, the serving chosen and how many were eaten. */
export interface FoodItem {
  /** Unique within the meal. */
  key: string;
  /** The catalog food it came from, if it still exists. */
  foodId: string | null;
  name: string;
  image: FoodImageKey | null;
  per100g: Nutrients;
  serving: Serving;
  quantity: number;
}

/** How a meal got into the diary. */
export type MealSource = "manual" | "photo" | "voice" | "assistant";

export interface MealEntry {
  id: string;
  type: MealType;
  /** Local date key, YYYY-MM-DD. */
  date: string;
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
