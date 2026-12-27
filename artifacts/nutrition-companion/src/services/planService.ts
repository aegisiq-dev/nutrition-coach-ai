import { samplePlanAlternatives } from "@/data/sample";
import type { DayPlan, PlannedMeal, Sourced } from "@/models";

import { isSupabaseConfigured } from "./config";
import { NotConnectedError } from "./errors";
import { sampleSession } from "./sampleSession";

function requireDemoMode() {
  if (isSupabaseConfigured) throw new NotConnectedError("Your diet plan");
}

export const planService = {
  async getWeekPlan(): Promise<Sourced<DayPlan[]>> {
    requireDemoMode();
    return { data: sampleSession.getPlan(), source: "sample" };
  },

  async getAlternatives(meal: PlannedMeal): Promise<Sourced<Omit<PlannedMeal, "id">[]>> {
    requireDemoMode();
    return { data: samplePlanAlternatives(meal.type, meal.title), source: "sample" };
  },

  async replaceMeal(mealId: string, replacement: Omit<PlannedMeal, "id">): Promise<void> {
    requireDemoMode();
    sampleSession.setPlan(
      sampleSession.getPlan().map((day) => ({
        ...day,
        meals: day.meals.map((meal) => (meal.id === mealId ? { ...replacement, id: meal.id } : meal)),
      })),
    );
  },
};
