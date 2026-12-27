import { sampleMealHistory, sampleWeekPlan } from "@/data/sample";
import type { DayPlan, MealEntry } from "@/models";

/**
 * The demonstration diary and plan for this app session. Edits made while no
 * backend is configured change these copies only, in memory: they are gone
 * when the app closes and are never sent anywhere.
 */
let meals: MealEntry[] | null = null;
let plan: DayPlan[] | null = null;

export const sampleSession = {
  getMeals(): MealEntry[] {
    meals ??= sampleMealHistory();
    return meals;
  },
  setMeals(next: MealEntry[]) {
    meals = next;
  },
  getPlan(): DayPlan[] {
    plan ??= sampleWeekPlan();
    return plan;
  },
  setPlan(next: DayPlan[]) {
    plan = next;
  },
};
