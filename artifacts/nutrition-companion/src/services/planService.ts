import { samplePlanAlternatives } from "@/data/sample";
import type { DayPlan, PlannedMeal, Sourced } from "@/models";

import { sampleSession } from "./sampleSession";

/** The plan is not stored in the backend yet: this is the labelled demonstration plan. */
export const planService = {
  async getWeekPlan(): Promise<Sourced<DayPlan[]>> {
    return { data: sampleSession.getPlan(), source: "sample" };
  },

  async getAlternatives(meal: PlannedMeal): Promise<Sourced<Omit<PlannedMeal, "id">[]>> {
    return { data: samplePlanAlternatives(meal.type, meal.title), source: "sample" };
  },

  async replaceMeal(mealId: string, replacement: Omit<PlannedMeal, "id">): Promise<void> {
    sampleSession.setPlan(
      sampleSession.getPlan().map((day) => ({
        ...day,
        meals: day.meals.map((meal) => (meal.id === mealId ? { ...replacement, id: meal.id } : meal)),
      })),
    );
  },
};
