/**
 * DEMONSTRATION DATA — for interface previews only.
 *
 * Every name and number in this file is illustrative. It is not nutrition
 * facts, not advice, and does not belong to any real person. Services return
 * it only for the diet plan, which is not saved yet, tagged `source: "sample"`,
 * and the plan screen shows a "Demo data" badge whenever it renders it.
 */
import { addDays, toDateKey } from "@/lib/date";
import type { DayPlan, FoodImageKey, MealType, PlannedMeal } from "@/models";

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
