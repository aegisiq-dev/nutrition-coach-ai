import { describe, expect, test } from "bun:test";

import type { DaySummary, MealEntry } from "@/models";

import { demoCoachReply } from "./coach";
import {
  buildInsights,
  consumedMacros,
  goalCompletion,
  macroTargetsFromCalories,
  mealMacros,
  progressRatio,
  remainingCalories,
} from "./nutrition";

const meal = (type: MealEntry["type"], calories: number, proteinG: number, quantity = 1): MealEntry => ({
  id: type,
  type,
  loggedAt: "2026-01-01T08:00:00.000Z",
  source: "manual",
  items: [
    {
      id: "a",
      name: "Item",
      serving: "1",
      image: "roti",
      quantity,
      macros: { calories, proteinG, carbsG: 10, fatG: 5 },
    },
  ],
});

describe("nutrition maths", () => {
  test("consumed macros add up across meals and items", () => {
    expect(consumedMacros([meal("breakfast", 300, 10), meal("lunch", 450, 20)])).toEqual({
      calories: 750,
      proteinG: 30,
      carbsG: 20,
      fatG: 10,
    });
  });

  test("an item counts once per serving eaten", () => {
    expect(mealMacros(meal("dinner", 120, 4, 2))).toEqual({ calories: 240, proteinG: 8, carbsG: 20, fatG: 10 });
    expect(mealMacros(meal("dinner", 120, 4, 0.5)).calories).toBe(60);
  });

  test("remaining calories is target minus consumed and goes negative when over", () => {
    expect(remainingCalories(2000, 1120)).toBe(880);
    expect(remainingCalories(2000, 2300)).toBe(-300);
  });

  test("progress ratio is clamped and safe without a target", () => {
    expect(progressRatio(500, 2000)).toBe(0.25);
    expect(progressRatio(2500, 2000)).toBe(1);
    expect(progressRatio(100, 0)).toBe(0);
  });

  test("macro targets use 4/4/9 kcal per gram", () => {
    expect(macroTargetsFromCalories(2000, { protein: 0.25, carbs: 0.45, fat: 0.3 })).toEqual({
      calories: 2000,
      proteinG: 125,
      carbsG: 225,
      fatG: 67,
    });
  });

  test("goal completion measures progress from start towards target, either direction", () => {
    expect(goalCompletion(80, 75, 70)).toBe(0.5);
    expect(goalCompletion(60, 62, 70)).toBeCloseTo(0.2);
    expect(goalCompletion(80, 82, 70)).toBe(0);
    expect(goalCompletion(80, 68, 70)).toBe(1);
  });
});

describe("day insights", () => {
  const targets = macroTargetsFromCalories(2000);
  const day = (meals: MealEntry[]): DaySummary => ({ date: "2026-01-01", targets, meals });

  test("an empty day only invites logging", () => {
    expect(buildInsights(day([])).map((i) => i.id)).toEqual(["no-meals"]);
  });

  test("going over the target is flagged", () => {
    const ids = buildInsights(day([meal("dinner", 2300, 130)])).map((i) => i.id);
    expect(ids).toContain("over-budget");
    expect(ids).not.toContain("budget-left");
  });

  test("low protein relative to calories is flagged", () => {
    const ids = buildInsights(day([meal("lunch", 1200, 20)])).map((i) => i.id);
    expect(ids).toEqual(["budget-left", "protein-behind", "dinner-open"]);
  });
});

describe("demo coach", () => {
  const summary: DaySummary = {
    date: "2026-01-01",
    targets: macroTargetsFromCalories(2000),
    meals: [meal("lunch", 1120, 40)],
  };

  test("answers calories left from the diary", () => {
    expect(demoCoachReply("How many calories do I have left?", { summary })).toContain("leaving 880 kcal");
  });

  test("answers protein so far from the diary", () => {
    expect(demoCoachReply("How is my protein today?", { summary })).toContain("40 g of protein out of 125 g");
  });

  test("declines questions it cannot work out from the diary", () => {
    expect(demoCoachReply("Is ghee healthy?", { summary })).toContain("until the AI coach is connected");
  });
});
