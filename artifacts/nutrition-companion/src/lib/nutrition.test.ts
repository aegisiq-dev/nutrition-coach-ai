import { describe, expect, test } from "bun:test";

import type { CatalogFood, DaySummary, MealEntry } from "@/models";

import { demoCoachReply } from "./coach";
import {
  addItem,
  buildInsights,
  consumedMacros,
  dailyTotals,
  itemGrams,
  itemMacros,
  goalCompletion,
  macroTargetsFromCalories,
  mealMacros,
  parseGrams,
  portionNutrition,
  progressRatio,
  remainingCalories,
  servingOptions,
} from "./nutrition";

/** A meal of one food whose serving weighs 100 g, so per-100 g values are also per serving. */
const meal = (type: MealEntry["type"], calories: number, proteinG: number, quantity = 1, date = "2026-01-01"): MealEntry => ({
  id: `${date}-${type}`,
  type,
  date,
  loggedAt: `${date}T08:00:00.000Z`,
  source: "manual",
  items: [
    {
      key: "a",
      foodId: "a",
      name: "Item",
      image: "roti",
      serving: { label: "100 g", grams: 100 },
      quantity,
      per100g: { calories, proteinG, carbsG: 10, fatG: 5, fiberG: 2 },
    },
  ],
});

const biryani: CatalogFood = {
  id: "biryani",
  name: "Chicken biryani",
  altNames: [],
  nameUrdu: null,
  nameRomanUrdu: null,
  category: "rice",
  per100g: { calories: 165, proteinG: 8, carbsG: 20, fatG: 6, fiberG: 0.8 },
  servings: [
    { label: "1 plate", grams: 300 },
    { label: "Half plate", grams: 150 },
  ],
  image: "biryani",
  dataSource: "test",
  verified: false,
  vegetarian: false,
};

describe("serving calculations", () => {
  test("consumed nutrition is portion grams / 100 x the per-100 g values", () => {
    const plate = portionNutrition(biryani.per100g, 300);
    expect(plate).toMatchObject({ calories: 495, proteinG: 24, carbsG: 60, fatG: 18 });
    expect(plate.fiberG).toBeCloseTo(2.4);
    expect(portionNutrition(biryani.per100g, 150).calories).toBe(247.5);
    expect(portionNutrition(biryani.per100g, 100)).toEqual(biryani.per100g);
    expect(portionNutrition(biryani.per100g, 0).calories).toBe(0);
  });

  test("unknown fibre stays unknown instead of becoming zero", () => {
    expect(portionNutrition({ ...biryani.per100g, fiberG: null }, 300).fiberG).toBeNull();
  });

  test("an item's grams are its serving weight times the number of servings", () => {
    const [item] = addItem([], biryani, biryani.servings[1], 3);
    expect(itemGrams(item)).toBe(450);
    expect(itemMacros(item).calories).toBe(742.5);
  });

  test("changing the serving or the amount changes the result proportionally", () => {
    const [plate] = addItem([], biryani, biryani.servings[0], 1);
    const half = { ...plate, serving: biryani.servings[1] };
    expect(itemMacros(half).proteinG).toBe(itemMacros(plate).proteinG / 2);
    expect(itemMacros({ ...plate, quantity: 2 }).calories).toBe(990);
  });

  test("the same food and serving is counted on one line; another serving gets its own", () => {
    let items = addItem([], biryani, biryani.servings[0], 1);
    items = addItem(items, biryani, biryani.servings[0], 1);
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(2);
    items = addItem(items, biryani, biryani.servings[1], 1);
    expect(items).toHaveLength(2);
    expect(new Set(items.map((i) => i.key)).size).toBe(2);
  });

  test("servings offered are the food's own plus 100 g", () => {
    expect(servingOptions(biryani).map((s) => s.label)).toEqual(["1 plate", "Half plate", "100 g"]);
    expect(servingOptions({ servings: [{ label: "1 small bowl", grams: 100 }] })).toHaveLength(1);
  });

  test("typed gram amounts are accepted only when usable", () => {
    expect(parseGrams("250")).toBe(250);
    expect(parseGrams(" 62,5 ")).toBe(62.5);
    expect(parseGrams("")).toBeNull();
    expect(parseGrams("0")).toBeNull();
    expect(parseGrams("-20")).toBeNull();
    expect(parseGrams("abc")).toBeNull();
    expect(parseGrams("2001")).toBeNull();
  });
});

describe("daily aggregation", () => {
  test("consumed macros add up across meals and items", () => {
    expect(consumedMacros([meal("breakfast", 300, 10), meal("lunch", 450, 20)])).toEqual({
      calories: 750,
      proteinG: 30,
      carbsG: 20,
      fatG: 10,
      fiberG: 4,
    });
  });

  test("an item counts once per serving eaten", () => {
    expect(mealMacros(meal("dinner", 120, 4, 2))).toEqual({ calories: 240, proteinG: 8, carbsG: 20, fatG: 10, fiberG: 4 });
    expect(mealMacros(meal("dinner", 120, 4, 0.5)).calories).toBe(60);
  });

  test("a day with no meals totals zero", () => {
    expect(consumedMacros([])).toEqual({ calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: null });
  });

  test("meals are grouped into one total per day", () => {
    const totals = dailyTotals([
      meal("breakfast", 300, 10, 1, "2026-01-01"),
      meal("dinner", 500, 30, 1, "2026-01-01"),
      meal("lunch", 400, 25, 2, "2026-01-02"),
    ]);
    expect(Object.keys(totals).sort()).toEqual(["2026-01-01", "2026-01-02"]);
    expect(totals["2026-01-01"].calories).toBe(800);
    expect(totals["2026-01-01"].proteinG).toBe(40);
    expect(totals["2026-01-02"].calories).toBe(800);
    expect(totals["2026-01-02"].proteinG).toBe(50);
  });

  test("a mixed day: biryani, two chapati and chai", () => {
    const item = (per100g: CatalogFood["per100g"], grams: number, quantity: number) => ({
      key: `${grams}-${quantity}`,
      foodId: null,
      name: "x",
      image: null,
      per100g,
      serving: { label: "s", grams },
      quantity,
    });
    const day: MealEntry = {
      ...meal("lunch", 0, 0),
      items: [
        item(biryani.per100g, 300, 1), // 495 kcal, 24 g protein
        item({ calories: 265, proteinG: 9, carbsG: 50, fatG: 3.5, fiberG: 7 }, 45, 2), // 238.5 kcal, 8.1 g
        item({ calories: 45, proteinG: 1.5, carbsG: 6.5, fatG: 1.5, fiberG: null }, 200, 1), // 90 kcal, 3 g
      ],
    };
    const total = consumedMacros([day]);
    expect(total.calories).toBeCloseTo(823.5);
    expect(total.proteinG).toBeCloseTo(35.1);
    expect(total.carbsG).toBeCloseTo(118);
    expect(total.fatG).toBeCloseTo(24.15);
    expect(total.fiberG).toBeCloseTo(8.7);
    expect(remainingCalories(2000, total.calories)).toBe(1177);
  });
});

describe("targets and progress", () => {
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
