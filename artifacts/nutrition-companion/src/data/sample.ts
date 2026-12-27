/**
 * SAMPLE DATA — for interface previews only.
 *
 * Every number in this file is illustrative. It is not nutrition facts, not
 * advice, and never mixed with a signed-in user's data: services return it
 * only while no backend is configured, tagged `source: "sample"`, and screens
 * show a "Sample data" badge whenever they render it.
 */
import { addDays, toDateKey } from "@/lib/date";
import { macroTargetsFromCalories } from "@/lib/nutrition";
import type { DayPlan, DaySummary, FoodItem, MealEntry, MealType, PlannedMeal, ProgressOverview } from "@/models";

const SAMPLE_CALORIE_TARGET = 2000;

const food = (
  id: string,
  name: string,
  serving: string,
  calories: number,
  proteinG: number,
  carbsG: number,
  fatG: number,
): FoodItem => ({ id, name, serving, macros: { calories, proteinG, carbsG, fatG } });

function at(day: Date, hours: number, minutes: number): string {
  const d = new Date(day);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

function mealsFor(day: Date, includeDinner: boolean): MealEntry[] {
  const key = toDateKey(day);
  const meals: MealEntry[] = [
    {
      id: `${key}-breakfast`,
      type: "breakfast",
      loggedAt: at(day, 8, 15),
      source: "manual",
      items: [
        food("paratha", "Paratha", "1 medium", 260, 5, 36, 11),
        food("omelette", "Anda omelette", "2 eggs", 190, 13, 2, 14),
        food("chai", "Doodh patti chai", "1 cup", 90, 3, 11, 4),
      ],
    },
    {
      id: `${key}-lunch`,
      type: "lunch",
      loggedAt: at(day, 13, 30),
      source: "manual",
      items: [
        food("daal-chawal", "Daal chawal", "1 plate", 420, 16, 70, 8),
        food("kachumber", "Kachumber salad", "1 bowl", 40, 1, 8, 0),
      ],
    },
    {
      id: `${key}-snack`,
      type: "snack",
      loggedAt: at(day, 17, 0),
      source: "manual",
      items: [food("fruit-chaat", "Fruit chaat", "1 bowl", 120, 2, 28, 1)],
    },
  ];
  if (includeDinner) {
    meals.push({
      id: `${key}-dinner`,
      type: "dinner",
      loggedAt: at(day, 20, 30),
      source: "manual",
      items: [
        food("karahi", "Chicken karahi", "1 serving", 380, 30, 8, 25),
        food("roti", "Roti", "2 pieces", 240, 8, 46, 2),
      ],
    });
  }
  return meals;
}

export function sampleDaySummary(dateKey: string, now: Date = new Date()): DaySummary {
  const todayKey = toDateKey(now);
  const yesterdayKey = toDateKey(addDays(now, -1));
  let meals: MealEntry[] = [];
  if (dateKey === todayKey) meals = mealsFor(now, false);
  else if (dateKey === yesterdayKey) meals = mealsFor(addDays(now, -1), true);
  return { date: dateKey, targets: macroTargetsFromCalories(SAMPLE_CALORIE_TARGET), meals };
}

export function sampleMealHistory(now: Date = new Date()): MealEntry[] {
  return [...mealsFor(now, false), ...mealsFor(addDays(now, -1), true)].sort((a, b) =>
    b.loggedAt.localeCompare(a.loggedAt),
  );
}

const planned = (type: MealType, title: string, description: string, calories: number): PlannedMeal => ({
  type,
  title,
  description,
  calories,
});

const PLAN_TEMPLATES: PlannedMeal[][] = [
  [
    planned("breakfast", "Anda paratha", "Whole-wheat paratha, masala omelette, chai", 480),
    planned("lunch", "Daal chawal", "Masoor daal, basmati rice, kachumber", 520),
    planned("snack", "Fruit chaat", "Seasonal fruit with chaat masala", 150),
    planned("dinner", "Chicken karahi", "Karahi with two rotis and raita", 650),
  ],
  [
    planned("breakfast", "Chana and roti", "Chana masala with one roti", 420),
    planned("lunch", "Chicken pulao", "Pulao with mint raita and salad", 580),
    planned("snack", "Dahi and nuts", "Plain dahi with a handful of almonds", 200),
    planned("dinner", "Palak paneer", "Palak paneer with two rotis", 560),
  ],
  [
    planned("breakfast", "Dalia", "Savoury dalia with vegetables", 350),
    planned("lunch", "Bhindi and roti", "Bhindi masala, two rotis, dahi", 500),
    planned("snack", "Roasted chana", "Bhuna chana with lemon", 160),
    planned("dinner", "Grilled fish", "Masala fish, rice and salad", 600),
  ],
];

export function sampleWeekPlan(now: Date = new Date()): DayPlan[] {
  return Array.from({ length: 7 }, (_, i) => ({
    date: toDateKey(addDays(now, i)),
    meals: PLAN_TEMPLATES[i % PLAN_TEMPLATES.length],
  }));
}

export function sampleProgress(now: Date = new Date()): ProgressOverview {
  const weeklyWeights = [78.4, 78.1, 77.9, 77.5, 77.6, 77.1, 76.8, 76.5];
  const dailyCalories = [1890, 2120, 1960, 2240, 1810, 2050, 1120];
  return {
    weights: weeklyWeights.map((weightKg, i) => ({
      date: toDateKey(addDays(now, -7 * (weeklyWeights.length - 1 - i))),
      weightKg,
    })),
    week: dailyCalories.map((calories, i) => ({
      date: toDateKey(addDays(now, -(dailyCalories.length - 1 - i))),
      calories,
      target: SAMPLE_CALORIE_TARGET,
    })),
    loggingStreakDays: 7,
  };
}
