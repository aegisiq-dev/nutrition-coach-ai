import type { DaySummary, FoodItem, Insight, Macros, MealEntry } from "@/models";

/** Atwater energy factors (kcal per gram). */
export const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;

export interface MacroSplit {
  protein: number;
  carbs: number;
  fat: number;
}

/**
 * Starting split used until a personalised plan exists.
 * It is a neutral default, not dietary advice.
 */
export const DEFAULT_MACRO_SPLIT: MacroSplit = { protein: 0.25, carbs: 0.45, fat: 0.3 };

export const ZERO_MACROS: Macros = { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 };

export function sumMacros(list: readonly Macros[]): Macros {
  return list.reduce<Macros>(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      proteinG: acc.proteinG + m.proteinG,
      carbsG: acc.carbsG + m.carbsG,
      fatG: acc.fatG + m.fatG,
    }),
    ZERO_MACROS,
  );
}

export function scaleMacros(macros: Macros, factor: number): Macros {
  return {
    calories: macros.calories * factor,
    proteinG: macros.proteinG * factor,
    carbsG: macros.carbsG * factor,
    fatG: macros.fatG * factor,
  };
}

/** Totals for an item: its per-serving values times the servings eaten. */
export function itemMacros(item: FoodItem): Macros {
  return scaleMacros(item.macros, item.quantity);
}

export function itemsMacros(items: readonly FoodItem[]): Macros {
  return sumMacros(items.map(itemMacros));
}

export function mealMacros(meal: MealEntry): Macros {
  return itemsMacros(meal.items);
}

export function consumedMacros(meals: readonly MealEntry[]): Macros {
  return sumMacros(meals.map(mealMacros));
}

/** Calories left for the day; negative when over the target. */
export function remainingCalories(target: number, consumed: number): number {
  return Math.round(target - consumed);
}

/** Share of a target reached, clamped to 0–1. A missing target counts as 0. */
export function progressRatio(value: number, target: number): number {
  if (!(target > 0) || !(value > 0)) return 0;
  return Math.min(1, value / target);
}

/** Gram targets for a calorie budget and a macro split that sums to 1. */
export function macroTargetsFromCalories(calories: number, split: MacroSplit = DEFAULT_MACRO_SPLIT): Macros {
  return {
    calories,
    proteinG: Math.round((calories * split.protein) / KCAL_PER_GRAM.protein),
    carbsG: Math.round((calories * split.carbs) / KCAL_PER_GRAM.carbs),
    fatG: Math.round((calories * split.fat) / KCAL_PER_GRAM.fat),
  };
}

/**
 * How far a weight goal has been reached, 0–1, measured from the starting
 * weight towards the target in whichever direction the target lies.
 */
export function goalCompletion(startKg: number, currentKg: number, targetKg: number): number {
  const total = targetKg - startKg;
  if (total === 0) return 1;
  return Math.min(1, Math.max(0, (currentKg - startKg) / total));
}

/**
 * Simple rule-based observations about a day. These are arithmetic on the
 * diary, not AI coaching; the AI layer will replace them once connected.
 */
export function buildInsights(summary: DaySummary): Insight[] {
  const consumed = consumedMacros(summary.meals);
  const { targets } = summary;
  const insights: Insight[] = [];

  if (summary.meals.length === 0) {
    return [
      {
        id: "no-meals",
        tone: "neutral",
        title: "Nothing logged yet",
        body: "Log your first meal and your day will start taking shape here.",
      },
    ];
  }

  const left = remainingCalories(targets.calories, consumed.calories);
  if (left < 0) {
    insights.push({
      id: "over-budget",
      tone: "attention",
      title: `${Math.abs(left)} kcal over today's target`,
      body: "A lighter next meal or a walk can help balance the day.",
    });
  } else {
    insights.push({
      id: "budget-left",
      tone: "positive",
      title: `${left} kcal left for today`,
      body: `You've used ${Math.round(progressRatio(consumed.calories, targets.calories) * 100)}% of your calorie target.`,
    });
  }

  const proteinShare = progressRatio(consumed.proteinG, targets.proteinG);
  const calorieShare = progressRatio(consumed.calories, targets.calories);
  if (calorieShare - proteinShare >= 0.15) {
    insights.push({
      id: "protein-behind",
      tone: "attention",
      title: "Protein is trailing your calories",
      body: `${Math.round(consumed.proteinG)} g of ${targets.proteinG} g so far. Daal, eggs, chicken or dahi can close the gap.`,
    });
  }

  const loggedTypes = new Set(summary.meals.map((m) => m.type));
  if (!loggedTypes.has("dinner") && loggedTypes.size > 0) {
    insights.push({
      id: "dinner-open",
      tone: "neutral",
      title: "Dinner is still open",
      body: "Log it when you eat to complete today's picture.",
    });
  }

  return insights;
}
