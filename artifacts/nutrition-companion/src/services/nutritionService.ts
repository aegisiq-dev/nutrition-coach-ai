import { sampleCatalog } from "@/data/sample";
import { toDateKey } from "@/lib/date";
import type { CatalogFood, MealDraft, MealEntry, Sourced } from "@/models";

import { isSupabaseConfigured } from "./config";
import { NotConnectedError } from "./errors";
import { sampleSession } from "./sampleSession";

/**
 * The food diary. Without a backend these work on the in-memory demonstration
 * diary, tagged as such. With Supabase configured they refuse rather than mix
 * demo data into a real account: the live queries are not built yet.
 */
function requireDemoMode(what: string) {
  if (isSupabaseConfigured) throw new NotConnectedError(what);
}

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
    requireDemoMode("Your food diary");
    const data = sampleSession
      .getMeals()
      .filter((meal) => toDateKey(new Date(meal.loggedAt)) === dateKey)
      .sort(oldestFirst);
    return { data, source: "sample" };
  },

  async getRecentMeals(limit: number): Promise<Sourced<MealEntry[]>> {
    requireDemoMode("Your meal history");
    return { data: [...sampleSession.getMeals()].sort(newestFirst).slice(0, limit), source: "sample" };
  },

  async getMeal(id: string): Promise<Sourced<MealEntry | null>> {
    requireDemoMode("Your food diary");
    return { data: sampleSession.getMeals().find((meal) => meal.id === id) ?? null, source: "sample" };
  },

  async searchFoods(query: string): Promise<Sourced<CatalogFood[]>> {
    requireDemoMode("The food database");
    const needle = query.trim().toLowerCase();
    const data = needle ? sampleCatalog.filter((food) => food.name.toLowerCase().includes(needle)) : sampleCatalog;
    return { data, source: "sample" };
  },

  async addMeal(draft: MealDraft): Promise<MealEntry> {
    requireDemoMode("Saving meals");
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
    requireDemoMode("Saving meals");
    sampleSession.setMeals(sampleSession.getMeals().map((meal) => (meal.id === id ? { ...meal, ...changes } : meal)));
  },

  async deleteMeal(id: string): Promise<void> {
    requireDemoMode("Deleting meals");
    sampleSession.setMeals(sampleSession.getMeals().filter((meal) => meal.id !== id));
  },
};
