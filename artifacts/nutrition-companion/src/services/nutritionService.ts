import { sampleDaySummary, sampleMealHistory } from "@/data/sample";
import type { DaySummary, MealEntry, Sourced } from "@/models";

import { isSupabaseConfigured } from "./config";
import { NotConnectedError } from "./errors";

/**
 * Diary reads. Without a backend these return bundled sample data, tagged as
 * such. With Supabase configured they refuse rather than show sample data to
 * a real account: the live queries are the next step, not built yet.
 */
export const nutritionService = {
  async getDaySummary(dateKey: string): Promise<Sourced<DaySummary>> {
    if (isSupabaseConfigured) throw new NotConnectedError("Your food diary");
    return { data: sampleDaySummary(dateKey), source: "sample" };
  },

  async getMealHistory(): Promise<Sourced<MealEntry[]>> {
    if (isSupabaseConfigured) throw new NotConnectedError("Your meal history");
    return { data: sampleMealHistory(), source: "sample" };
  },
};
