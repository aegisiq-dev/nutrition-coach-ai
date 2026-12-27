/**
 * DEMONSTRATION DATA — for interface previews only.
 *
 * Every name and number in this file is illustrative. It is not nutrition
 * facts, not advice, and does not belong to any real person. Services return
 * it only while no backend is configured, tagged `source: "sample"`, and
 * screens show a "Demo data" badge whenever they render it.
 */
import { addDays, toDateKey } from "@/lib/date";
import type {
  CatalogFood,
  DayPlan,
  FoodImageKey,
  FoodItem,
  MealEntry,
  MealType,
  PlannedMeal,
  ProgressOverview,
  UserProfile,
} from "@/models";

export const SAMPLE_CALORIE_TARGET = 2000;

export const sampleProfile: UserProfile = {
  name: "Ayesha Khan",
  age: 29,
  heightCm: 162,
  weightKg: 76.5,
  targetWeightKg: 72,
  dailyCalorieTarget: SAMPLE_CALORIE_TARGET,
  goal: "lose",
  activityLevel: "light",
  dietaryPreference: "halal",
  allergies: ["Nuts"],
  healthConsiderations: [],
  weightUnit: "kg",
  notifications: { mealReminders: true, waterReminders: false, weeklySummary: true, coachTips: false },
};

const catalogFood = (
  id: string,
  name: string,
  serving: string,
  calories: number,
  proteinG: number,
  carbsG: number,
  fatG: number,
  image: FoodImageKey,
): CatalogFood => ({ id, name, serving, image, macros: { calories, proteinG, carbsG, fatG } });

export const sampleCatalog: CatalogFood[] = [
  catalogFood("paratha", "Paratha", "1 medium", 260, 5, 36, 11, "paratha"),
  catalogFood("omelette", "Anda omelette", "2 eggs", 190, 13, 2, 14, "omelette"),
  catalogFood("chai", "Doodh patti chai", "1 cup", 90, 3, 11, 4, "chai"),
  catalogFood("daal-chawal", "Daal chawal", "1 plate", 420, 16, 70, 8, "daal-chawal"),
  catalogFood("kachumber", "Kachumber salad", "1 bowl", 40, 1, 8, 0, "salad"),
  catalogFood("fruit-chaat", "Fruit chaat", "1 bowl", 120, 2, 28, 1, "fruit-chaat"),
  catalogFood("karahi", "Chicken karahi", "1 serving", 380, 30, 8, 25, "karahi"),
  catalogFood("roti", "Roti", "1 piece", 120, 4, 23, 1, "roti"),
  catalogFood("biryani", "Chicken biryani", "1 plate", 550, 28, 68, 18, "biryani"),
  catalogFood("chana", "Chana masala", "1 bowl", 280, 12, 38, 9, "chana"),
  catalogFood("palak-paneer", "Palak paneer", "1 bowl", 320, 16, 12, 23, "palak-paneer"),
  catalogFood("dahi", "Dahi", "1 small bowl", 100, 6, 8, 5, "dahi"),
  catalogFood("pulao", "Chicken pulao", "1 plate", 480, 24, 62, 14, "pulao"),
  catalogFood("dalia", "Savoury dalia", "1 bowl", 250, 8, 44, 5, "dalia"),
  catalogFood("fish", "Grilled masala fish", "1 fillet", 260, 34, 3, 12, "fish"),
  catalogFood("bhindi", "Bhindi masala", "1 bowl", 180, 4, 16, 11, "bhindi"),
];

const item = (foodId: string, quantity = 1): FoodItem => {
  const food = sampleCatalog.find((f) => f.id === foodId);
  if (!food) throw new Error(`Unknown sample food: ${foodId}`);
  return { ...food, quantity };
};

function at(day: Date, hours: number, minutes: number): string {
  const d = new Date(day);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

const entry = (day: Date, type: MealType, hours: number, minutes: number, items: FoodItem[]): MealEntry => ({
  id: `${toDateKey(day)}-${type}`,
  type,
  loggedAt: at(day, hours, minutes),
  source: "manual",
  items,
});

/** Three days of meals ending today; today's dinner is left open on purpose. */
export function sampleMealHistory(now: Date = new Date()): MealEntry[] {
  const yesterday = addDays(now, -1);
  const twoDaysAgo = addDays(now, -2);
  return [
    entry(now, "breakfast", 8, 15, [item("paratha"), item("omelette"), item("chai")]),
    entry(now, "lunch", 13, 30, [item("daal-chawal"), item("kachumber")]),
    entry(now, "snack", 17, 0, [item("fruit-chaat")]),

    entry(yesterday, "breakfast", 8, 0, [item("paratha"), item("omelette"), item("chai")]),
    entry(yesterday, "lunch", 13, 15, [item("daal-chawal"), item("kachumber")]),
    entry(yesterday, "snack", 16, 45, [item("fruit-chaat")]),
    entry(yesterday, "dinner", 20, 30, [item("karahi"), item("roti", 2)]),

    entry(twoDaysAgo, "breakfast", 8, 30, [item("chana"), item("roti")]),
    entry(twoDaysAgo, "lunch", 13, 45, [item("pulao"), item("dahi")]),
    entry(twoDaysAgo, "dinner", 20, 15, [item("palak-paneer"), item("roti", 2)]),
  ];
}

type PlanTemplate = Omit<PlannedMeal, "id">;

const planned = (
  type: MealType,
  title: string,
  portion: string,
  reason: string,
  image: FoodImageKey,
  calories: number,
  proteinG: number,
  carbsG: number,
  fatG: number,
): PlanTemplate => ({ type, title, portion, reason, image, macros: { calories, proteinG, carbsG, fatG } });

const PLAN_TEMPLATES: PlanTemplate[][] = [
  [
    planned("breakfast", "Anda paratha", "1 paratha, 2-egg omelette, 1 cup chai", "A filling start with protein from the eggs.", "paratha", 540, 21, 49, 29),
    planned("lunch", "Daal chawal with kachumber", "1 plate daal chawal, 1 bowl salad", "Lentils and rice together, with salad for fibre.", "daal-chawal", 460, 17, 78, 8),
    planned("snack", "Fruit chaat", "1 bowl", "Something sweet and light for the afternoon.", "fruit-chaat", 120, 2, 28, 1),
    planned("dinner", "Chicken karahi with roti", "1 serving karahi, 2 rotis", "The day's main protein, kept to two rotis.", "karahi", 620, 38, 54, 27),
  ],
  [
    planned("breakfast", "Chana with roti", "1 bowl chana, 1 roti", "Chickpeas keep you full through the morning.", "chana", 400, 16, 61, 10),
    planned("lunch", "Chicken pulao with dahi", "1 plate pulao, 1 small bowl dahi", "A one-plate lunch, with dahi alongside.", "pulao", 580, 30, 70, 19),
    planned("snack", "Dahi bowl", "1 small bowl", "A small protein top-up between meals.", "dahi", 100, 6, 8, 5),
    planned("dinner", "Palak paneer with roti", "1 bowl, 2 rotis", "A vegetarian dinner with greens.", "palak-paneer", 560, 24, 58, 25),
  ],
  [
    planned("breakfast", "Savoury dalia", "1 bowl", "A lighter breakfast after a heavier day.", "dalia", 250, 8, 44, 5),
    planned("lunch", "Bhindi with roti and dahi", "1 bowl bhindi, 2 rotis, 1 small bowl dahi", "Vegetables at the centre of the plate.", "bhindi", 520, 18, 70, 17),
    planned("snack", "Fruit chaat", "1 bowl", "Something sweet and light for the afternoon.", "fruit-chaat", 120, 2, 28, 1),
    planned("dinner", "Grilled masala fish", "1 fillet, 1 bowl salad, 1 roti", "High in protein and easy on the calories.", "fish", 420, 39, 34, 13),
  ],
];

const EXTRA_ALTERNATIVES: PlanTemplate[] = [
  planned("lunch", "Chicken biryani", "1 plate with kachumber", "A treat that still fits when the rest of the day is light.", "biryani", 590, 29, 76, 18),
  planned("dinner", "Chicken biryani", "1 plate with kachumber", "A treat that still fits when the rest of the day is light.", "biryani", 590, 29, 76, 18),
  planned("breakfast", "Omelette with roti", "2-egg omelette, 1 roti, 1 cup chai", "Protein first, with less oil than a paratha.", "omelette", 400, 20, 36, 19),
  planned("snack", "Chai and a small bowl of chana", "1 cup chai, half bowl chana", "A savoury option for the evening.", "chai", 230, 9, 30, 9),
];

export function sampleWeekPlan(now: Date = new Date()): DayPlan[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = toDateKey(addDays(now, i));
    return {
      date,
      meals: PLAN_TEMPLATES[i % PLAN_TEMPLATES.length].map((meal) => ({ ...meal, id: `${date}-${meal.type}` })),
    };
  });
}

/** Other meals of the same type that could replace a planned one. */
export function samplePlanAlternatives(type: MealType, excludeTitle: string): Omit<PlannedMeal, "id">[] {
  const seen = new Set<string>([excludeTitle]);
  return [...PLAN_TEMPLATES.flat(), ...EXTRA_ALTERNATIVES].filter((meal) => {
    if (meal.type !== type || seen.has(meal.title)) return false;
    seen.add(meal.title);
    return true;
  });
}

export function sampleProgress(now: Date = new Date()): ProgressOverview {
  const weeklyWeights = [78.4, 78.1, 77.9, 77.5, 77.6, 77.1, 76.8, 76.5];
  const days = [
    { calories: 1890, proteinG: 92, carbsG: 230, fatG: 62, waterGoalMet: true },
    { calories: 2120, proteinG: 101, carbsG: 262, fatG: 72, waterGoalMet: true },
    { calories: 1960, proteinG: 88, carbsG: 241, fatG: 66, waterGoalMet: false },
    { calories: 2240, proteinG: 110, carbsG: 270, fatG: 80, waterGoalMet: true },
    { calories: 1810, proteinG: 84, carbsG: 215, fatG: 60, waterGoalMet: true },
    { calories: 2050, proteinG: 96, carbsG: 250, fatG: 70, waterGoalMet: false },
    { calories: 1120, proteinG: 40, carbsG: 155, fatG: 38, waterGoalMet: false },
  ];
  const summaries = [
    { averageCalories: 2090, weightChangeKg: 0.1, daysLogged: 6 },
    { averageCalories: 2010, weightChangeKg: -0.5, daysLogged: 7 },
    { averageCalories: 1985, weightChangeKg: -0.3, daysLogged: 6 },
    { averageCalories: 1884, weightChangeKg: -0.3, daysLogged: 7 },
  ];
  return {
    weights: weeklyWeights.map((weightKg, i) => ({
      date: toDateKey(addDays(now, -7 * (weeklyWeights.length - 1 - i))),
      weightKg,
    })),
    week: days.map((day, i) => ({
      ...day,
      date: toDateKey(addDays(now, -(days.length - 1 - i))),
      target: SAMPLE_CALORIE_TARGET,
      mealsLogged: true,
    })),
    weeklySummaries: summaries.map((summary, i) => ({
      ...summary,
      weekStart: toDateKey(addDays(now, -7 * (summaries.length - i) + 1)),
    })),
    loggingStreakDays: 7,
  };
}
