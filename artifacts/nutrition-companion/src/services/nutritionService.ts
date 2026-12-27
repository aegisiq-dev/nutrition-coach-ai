import { sampleCatalog } from "@/data/sample";
import { toDateKey } from "@/lib/date";
import type { CatalogFood, MealDraft, MealEntry, Sourced } from "@/models";

import { sampleSession } from "./sampleSession";

/**
 * The food diary. Meals are not stored in the backend yet, so these work on
 * the in-memory demonstration diary and return it tagged `source: "sample"`,
 * which screens show with a "Demo data" badge.
 */

const newestFirst = (a: MealEntry, b: MealEntry) => b.loggedAt.localeCompare(a.loggedAt);
const oldestFirst = (a: MealEntry, b: MealEntry) => a.loggedAt.localeCompare(b.loggedAt);

function loggedAtFor(dateKey: string): string {
  const now = new Date();
  if (dateKey === toDateKey(now)) return now.toISOString();
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0).toISOString();
}

export const nutritionService = {
  async getMealsForDate(dateKey: string): Promise<Sourced<MealEntry[]>> {
    const data = sampleSession
      .getMeals()
      .filter((meal) => toDateKey(new Date(meal.loggedAt)) === dateKey)
      .sort(oldestFirst);
    return { data, source: "sample" };
  },

  async getRecentMeals(limit: number): Promise<Sourced<MealEntry[]>> {
    return { data: [...sampleSession.getMeals()].sort(newestFirst).slice(0, limit), source: "sample" };
  },

  async getMeal(id: string): Promise<Sourced<MealEntry | null>> {
    return { data: sampleSession.getMeals().find((meal) => meal.id === id) ?? null, source: "sample" };
  },

  async searchFoods(query: string): Promise<Sourced<CatalogFood[]>> {
    const needle = query.trim().toLowerCase();
    const data = needle ? sampleCatalog.filter((food) => food.name.toLowerCase().includes(needle)) : sampleCatalog;
    return { data, source: "sample" };
  },

  async addMeal(draft: MealDraft): Promise<MealEntry> {
    const meal: MealEntry = {
      id: `meal-${Date.now()}`,
      type: draft.type,
      loggedAt: loggedAtFor(draft.date),
      items: draft.items,
      source: "manual",
    };
    sampleSession.setMeals([...sampleSession.getMeals(), meal]);
    return meal;
  },

  async updateMeal(id: string, changes: Pick<MealDraft, "type" | "items">): Promise<void> {
    sampleSession.setMeals(sampleSession.getMeals().map((meal) => (meal.id === id ? { ...meal, ...changes } : meal)));
  },

  async deleteMeal(id: string): Promise<void> {
    sampleSession.setMeals(sampleSession.getMeals().filter((meal) => meal.id !== id));
  },
};
