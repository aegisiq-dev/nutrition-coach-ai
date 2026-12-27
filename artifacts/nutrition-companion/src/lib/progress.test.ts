import { describe, expect, test } from "bun:test";

import { buildProgressOverview, type DayTotals } from "./progress";

const day = (date: string, calories: number): DayTotals => ({ date, calories, proteinG: 50, carbsG: 100, fatG: 30 });

describe("progress overview", () => {
  const overview = buildProgressOverview({
    today: "2026-03-10",
    totals: [day("2026-03-10", 1800), day("2026-03-09", 2200), day("2026-03-08", 2000), day("2026-03-06", 1500), day("2026-02-20", 1000)],
    weights: [
      { date: "2026-03-04", weightKg: 80 },
      { date: "2026-03-09", weightKg: 79.2 },
    ],
    waterGoalDates: ["2026-03-09"],
    calorieTarget: 2000,
  });

  test("the week is the last seven days, oldest first, with days without meals at zero", () => {
    expect(overview.week.map((d) => d.date)).toEqual([
      "2026-03-04", "2026-03-05", "2026-03-06", "2026-03-07", "2026-03-08", "2026-03-09", "2026-03-10",
    ]);
    expect(overview.week.map((d) => d.calories)).toEqual([0, 0, 1500, 0, 2000, 2200, 1800]);
    expect(overview.week.map((d) => d.mealsLogged)).toEqual([false, false, true, false, true, true, true]);
    expect(overview.week.every((d) => d.target === 2000)).toBe(true);
    expect(overview.week[5].waterGoalMet).toBe(true);
  });

  test("the streak counts consecutive logged days ending today", () => {
    expect(overview.loggingStreakDays).toBe(3);
  });

  test("weekly averages use only the days that were logged", () => {
    const latest = overview.weeklySummaries[overview.weeklySummaries.length - 1];
    expect(latest.weekStart).toBe("2026-03-04");
    expect(latest.daysLogged).toBe(4);
    expect(latest.averageCalories).toBe(1875);
    expect(latest.weightChangeKg).toBeCloseTo(-0.8);
  });

  test("nothing logged gives zeros, not invented numbers", () => {
    const empty = buildProgressOverview({ today: "2026-03-10", totals: [], weights: [], waterGoalDates: [], calorieTarget: 2000 });
    expect(empty.week.every((d) => d.calories === 0 && !d.mealsLogged)).toBe(true);
    expect(empty.loggingStreakDays).toBe(0);
    expect(empty.weeklySummaries.every((w) => w.daysLogged === 0 && w.averageCalories === 0)).toBe(true);
  });
});
