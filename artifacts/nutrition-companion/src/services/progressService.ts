import { addDays, fromDateKey, toDateKey } from "@/lib/date";
import { buildProgressOverview } from "@/lib/progress";
import type { ProgressOverview, Sourced } from "@/models";

import { mealRecords, progressRecords } from "./cloud";

/** One glass in the water tracker. */
export const GLASS_ML = 250;
export const DAILY_WATER_GLASSES = 8;

/** Progress is read from the person's saved meals, weigh-ins and water; nothing is estimated. */
export const progressService = {
  async getOverview(userId: string, today: string, calorieTarget: number, currentWeightKg: number): Promise<Sourced<ProgressOverview>> {
    const from = toDateKey(addDays(fromDateKey(today), -27));
    const weightsFrom = toDateKey(addDays(fromDateKey(today), -180));
    const [totals, days, weights] = await Promise.all([
      mealRecords.dailyTotals(userId, from, today),
      progressRecords.listDays(userId, from, today),
      progressRecords.listWeights(userId, weightsFrom),
    ]);
    const history = weights.map((row) => ({ date: row.measured_on, weightKg: row.weight_kg }));
    return {
      source: "live",
      data: buildProgressOverview({
        today,
        calorieTarget,
        totals: totals.flatMap((row) =>
          row.local_date && (row.meals_logged ?? 0) > 0
            ? {
                date: row.local_date,
                calories: row.calories_kcal ?? 0,
                proteinG: row.protein_g ?? 0,
                carbsG: row.carbs_g ?? 0,
                fatG: row.fat_g ?? 0,
              }
            : [],
        ),
        // Until a weigh-in is recorded, the weight from the profile is the only point.
        weights: history.length || !(currentWeightKg > 0) ? history : [{ date: today, weightKg: currentWeightKg }],
        waterGoalDates: days.filter((row) => row.water_ml >= GLASS_ML * DAILY_WATER_GLASSES).map((row) => row.progress_date),
      }),
    };
  },

  async getGlasses(userId: string, date: string): Promise<number> {
    const row = await progressRecords.getDay(userId, date);
    return Math.min(DAILY_WATER_GLASSES, Math.round((row?.water_ml ?? 0) / GLASS_ML));
  },

  async setGlasses(userId: string, date: string, glasses: number): Promise<void> {
    const clamped = Math.max(0, Math.min(DAILY_WATER_GLASSES, glasses));
    await progressRecords.saveDay(userId, date, { water_ml: clamped * GLASS_ML });
  },
};
