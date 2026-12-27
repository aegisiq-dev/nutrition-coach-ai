import type { MealType } from "./nutrition";

export interface PlannedMeal {
  type: MealType;
  title: string;
  description: string;
  calories: number;
}

export interface DayPlan {
  /** Local date key, YYYY-MM-DD. */
  date: string;
  meals: PlannedMeal[];
}
