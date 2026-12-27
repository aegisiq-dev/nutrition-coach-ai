import type { CatalogFood, DaySummary, FoodItem, Insight, Macros, MealEntry, Nutrients, Serving } from "@/models";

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

/** Adds nutrition up. Fibre is the sum of the known values, or null when none is known. */
export function sumNutrients(list: readonly Nutrients[]): Nutrients {
  const known = list.filter((n) => n.fiberG !== null);
  return {
    ...sumMacros(list),
    fiberG: known.length ? known.reduce((sum, n) => sum + (n.fiberG ?? 0), 0) : null,
  };
}

/** Limits for one line of a meal; the database enforces the same ones. */
export const MAX_SERVING_GRAMS = 2000;
export const MAX_QUANTITY = 50;

/**
 * The one nutrition formula in the app:
 * consumed = (portion grams / 100) x nutrition per 100 grams.
 */
export function portionNutrition(per100g: Nutrients, grams: number): Nutrients {
  const factor = grams > 0 ? grams / 100 : 0;
  return {
    calories: per100g.calories * factor,
    proteinG: per100g.proteinG * factor,
    carbsG: per100g.carbsG * factor,
    fatG: per100g.fatG * factor,
    fiberG: per100g.fiberG === null ? null : per100g.fiberG * factor,
  };
}

/** Grams eaten of an item: the weight of its serving times how many were eaten. */
export function itemGrams(item: Pick<FoodItem, "serving" | "quantity">): number {
  return item.serving.grams * item.quantity;
}

export function itemMacros(item: FoodItem): Nutrients {
  return portionNutrition(item.per100g, itemGrams(item));
}

export function itemsMacros(items: readonly FoodItem[]): Nutrients {
  return sumNutrients(items.map(itemMacros));
}

export function mealMacros(meal: MealEntry): Nutrients {
  return itemsMacros(meal.items);
}

export function consumedMacros(meals: readonly MealEntry[]): Nutrients {
  return sumNutrients(meals.map(mealMacros));
}

/** Every saved meal added up per local day. */
export function dailyTotals(meals: readonly MealEntry[]): Record<string, Nutrients> {
  const byDate: Record<string, MealEntry[]> = {};
  for (const meal of meals) (byDate[meal.date] ??= []).push(meal);
  return Object.fromEntries(Object.entries(byDate).map(([date, list]) => [date, consumedMacros(list)]));
}

/** The servings offered for a food: its own, then plain 100 g. */
export function servingOptions(food: Pick<CatalogFood, "servings">): Serving[] {
  const options = [...food.servings];
  if (!options.some((s) => s.grams === 100)) options.push({ label: "100 g", grams: 100 });
  return options;
}

/** A meal item seen as a catalog food, for when the catalog entry is gone or still loading. */
export function itemAsFood(item: FoodItem): CatalogFood {
  return {
    id: item.foodId ?? item.key,
    name: item.name,
    altNames: [],
    nameUrdu: null,
    nameRomanUrdu: null,
    category: null,
    per100g: item.per100g,
    servings: [item.serving],
    image: item.image,
    dataSource: "Saved with this meal",
    verified: false,
    vegetarian: false,
  };
}

/** Whether a food's names contain the text; used to filter short lists already on the device. */
export function foodMatches(food: CatalogFood, text: string): boolean {
  const needle = text.trim().toLowerCase();
  if (!needle) return true;
  return [food.name, food.nameRomanUrdu ?? "", food.nameUrdu ?? "", ...food.altNames].some((name) =>
    name.toLowerCase().includes(needle),
  );
}

/** A typed weight in grams, or null when it is not a usable portion. */
export function parseGrams(text: string): number | null {
  const value = Number(text.trim().replace(",", "."));
  if (!Number.isFinite(value) || value <= 0 || value > MAX_SERVING_GRAMS) return null;
  return Math.round(value * 10) / 10;
}

/** "300 g", without a trailing ".0". */
export function formatGrams(grams: number): string {
  return `${Math.round(grams * 10) / 10} g`;
}

/**
 * Puts a food into a meal's list. The same food with the same serving is
 * counted on the existing line instead of appearing twice.
 */
export function addItem(items: readonly FoodItem[], food: CatalogFood, serving: Serving, quantity: number): FoodItem[] {
  const existing = items.find(
    (item) => item.foodId === food.id && item.serving.grams === serving.grams && item.serving.label === serving.label,
  );
  if (existing) {
    return items.map((item) =>
      item === existing ? { ...item, quantity: Math.min(MAX_QUANTITY, item.quantity + quantity) } : item,
    );
  }
  let n = items.length;
  const keys = new Set(items.map((item) => item.key));
  while (keys.has(`new-${n}`)) n += 1;
  return [
    ...items,
    { key: `new-${n}`, foodId: food.id, name: food.name, image: food.image, per100g: food.per100g, serving, quantity },
  ];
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
