import type { FoodImageKey, Macros, MealType } from "./nutrition";

export interface PlannedMeal {
  id: string;
  type: MealType;
  title: string;
  /** What to put on the plate, e.g. "1 serving karahi, 2 rotis". */
  portion: string;
  /** Why this meal is suggested. */
  reason: string;
  macros: Macros;
  image: FoodImageKey;
}

export interface DayPlan {
  /** Local date key, YYYY-MM-DD. */
  date: string;
  meals: PlannedMeal[];
}
