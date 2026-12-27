import type { DailyNutrition, ProgressOverview, WeekSummary, WeightEntry } from "@/models";

import { addDays, fromDateKey, toDateKey } from "./date";

/** A day's saved totals, as added up from its meals. */
export interface DayTotals {
  date: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface ProgressInput {
  /** Local date key of today. */
  today: string;
  /** Days that have at least one meal, any order. */
  totals: readonly DayTotals[];
  /** Weigh-ins, oldest first. */
  weights: readonly WeightEntry[];
  /** Dates on which the water goal was reached. */
  waterGoalDates: readonly string[];
  calorieTarget: number;
}

const WEEKS = 4;

/** Turns saved daily totals and weigh-ins into the progress screen's figures. Pure arithmetic. */
export function buildProgressOverview({ today, totals, weights, waterGoalDates, calorieTarget }: ProgressInput): ProgressOverview {
  const byDate = new Map(totals.map((day) => [day.date, day]));
  const water = new Set(waterGoalDates);
  const end = fromDateKey(today);
  const dateAt = (daysAgo: number) => toDateKey(addDays(end, -daysAgo));

  const week: DailyNutrition[] = Array.from({ length: 7 }, (_, i) => {
    const date = dateAt(6 - i);
    const day = byDate.get(date);
    return {
      date,
      calories: day?.calories ?? 0,
      proteinG: day?.proteinG ?? 0,
      carbsG: day?.carbsG ?? 0,
      fatG: day?.fatG ?? 0,
      target: calorieTarget,
      mealsLogged: day !== undefined,
      waterGoalMet: water.has(date),
    };
  });

  const weeklySummaries: WeekSummary[] = Array.from({ length: WEEKS }, (_, i) => {
    const firstDaysAgo = 7 * (WEEKS - i) - 1;
    const dates = Array.from({ length: 7 }, (_, d) => dateAt(firstDaysAgo - d));
    const logged = dates.flatMap((date) => byDate.get(date) ?? []);
    const weighed = weights.filter((w) => w.date >= dates[0] && w.date <= dates[6]);
    return {
      weekStart: dates[0],
      averageCalories: logged.length ? logged.reduce((sum, day) => sum + day.calories, 0) / logged.length : 0,
      weightChangeKg: weighed.length > 1 ? weighed[weighed.length - 1].weightKg - weighed[0].weightKg : 0,
      daysLogged: logged.length,
    };
  });

  // A streak still counts today if nothing is logged yet, as long as yesterday was.
  let streak = 0;
  for (let daysAgo = byDate.has(today) ? 0 : 1; byDate.has(dateAt(daysAgo)); daysAgo += 1) streak += 1;

  return { weights: [...weights], week, weeklySummaries, loggingStreakDays: streak };
}
