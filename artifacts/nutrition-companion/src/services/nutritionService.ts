import { toDateKey } from "@/lib/date";
import { MAX_QUANTITY, MAX_SERVING_GRAMS } from "@/lib/nutrition";
import {
  FOOD_CATEGORIES,
  FOOD_IMAGE_KEYS,
  MEAL_TYPES,
  type CatalogFood,
  type FoodCategory,
  type FoodImageKey,
  type FoodItem,
  type MealDraft,
  type MealEntry,
  type MealSource,
  type MealType,
  type Sourced,
} from "@/models";

import { foodRecords, mealRecords, type FoodRow, type MealItemRow, type MealRow, type NewMealItem } from "./cloud";

/**
 * The food catalog and the food diary, read from and saved to the backend.
 * Nothing here is calculated: rows are only translated to the app's models,
 * and all nutrition arithmetic is in `lib/nutrition`.
 */

const imageKey = (value: string | null): FoodImageKey | null =>
  FOOD_IMAGE_KEYS.includes(value as FoodImageKey) ? (value as FoodImageKey) : null;

const category = (value: string | null): FoodCategory | null =>
  FOOD_CATEGORIES.includes(value as FoodCategory) ? (value as FoodCategory) : null;

function toCatalogFood(row: FoodRow): CatalogFood {
  const extras = [...row.food_servings].sort((a, b) => a.position - b.position);
  return {
    id: row.id,
    name: row.name,
    altNames: row.alt_names,
    nameUrdu: row.name_ur,
    nameRomanUrdu: row.name_roman_urdu,
    category: category(row.category),
    per100g: {
      calories: row.calories_kcal,
      proteinG: row.protein_g,
      carbsG: row.carbs_g,
      fatG: row.fat_g,
      fiberG: row.fiber_g,
    },
    servings: [
      { label: row.serving_description, grams: row.serving_size_g },
      ...extras.map((serving) => ({ label: serving.label, grams: serving.grams })),
    ],
    image: imageKey(row.image_key),
    dataSource: row.data_source,
    verified: row.verification_status === "verified",
    vegetarian: row.is_vegetarian,
  };
}

function toFoodItem(row: MealItemRow, images: Map<string, FoodImageKey | null>): FoodItem {
  return {
    key: row.id,
    foodId: row.food_item_id,
    name: row.name,
    image: (row.food_item_id && images.get(row.food_item_id)) || null,
    per100g: {
      calories: row.calories_kcal,
      proteinG: row.protein_g,
      carbsG: row.carbs_g,
      fatG: row.fat_g,
      fiberG: row.fiber_g,
    },
    serving: { label: row.serving_description, grams: row.serving_g },
    quantity: row.quantity,
  };
}

async function toMealEntries(list: MealRow[]): Promise<MealEntry[]> {
  const foodIds = [...new Set(list.flatMap((meal) => meal.meal_items.flatMap((item) => item.food_item_id ?? [])))];
  const foods = await foodRecords.getMany(foodIds);
  const images = new Map(foods.map((food) => [food.id, imageKey(food.image_key)]));
  return list.map((meal) => ({
    id: meal.id,
    type: MEAL_TYPES.includes(meal.meal_type as MealType) ? (meal.meal_type as MealType) : "snack",
    date: meal.local_date,
    loggedAt: meal.eaten_at,
    source: meal.source as MealSource,
    items: [...meal.meal_items].sort((a, b) => a.position - b.position).map((item) => toFoodItem(item, images)),
  }));
}

function toItemRecords(items: FoodItem[]): NewMealItem[] {
  if (items.length === 0) throw new Error("A meal needs at least one food.");
  return items.map((item) => {
    if (!(item.quantity > 0 && item.quantity <= MAX_QUANTITY)) throw new Error(`Choose an amount for ${item.name}.`);
    if (!(item.serving.grams > 0 && item.serving.grams <= MAX_SERVING_GRAMS)) {
      throw new Error(`Choose a serving for ${item.name}.`);
    }
    return {
      food_item_id: item.foodId,
      name: item.name,
      serving_description: item.serving.label,
      serving_g: item.serving.grams,
      quantity: item.quantity,
      calories_kcal: item.per100g.calories,
      protein_g: item.per100g.proteinG,
      carbs_g: item.per100g.carbsG,
      fat_g: item.per100g.fatG,
      fiber_g: item.per100g.fiberG,
    };
  });
}

/** Now for today; midday for a meal added to another day. */
function eatenAtFor(dateKey: string): string {
  const now = new Date();
  if (dateKey === toDateKey(now)) return now.toISOString();
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0).toISOString();
}

const live = <T>(data: T): Sourced<T> => ({ data, source: "live" });

export interface FoodSearch {
  query: string;
  category: FoodCategory | null;
}

export const nutritionService = {
  async getMealsForDate(userId: string, dateKey: string): Promise<Sourced<MealEntry[]>> {
    return live(await toMealEntries(await mealRecords.listForDate(userId, dateKey)));
  },

  async getRecentMeals(userId: string, limit: number): Promise<Sourced<MealEntry[]>> {
    return live(await toMealEntries(await mealRecords.listRecent(userId, limit)));
  },

  async getMeal(id: string): Promise<Sourced<MealEntry | null>> {
    const row = await mealRecords.get(id);
    return live(row ? (await toMealEntries([row]))[0] : null);
  },

  async searchFoods({ query, category: only }: FoodSearch): Promise<CatalogFood[]> {
    return (await foodRecords.search(query, only)).map(toCatalogFood);
  },

  async getFood(id: string): Promise<CatalogFood | null> {
    const row = await foodRecords.get(id);
    return row ? toCatalogFood(row) : null;
  },

  async getFavouriteFoods(userId: string): Promise<CatalogFood[]> {
    return (await foodRecords.getMany(await foodRecords.favouriteIds(userId))).map(toCatalogFood);
  },

  /** Foods from the person's latest meals, most recent first. */
  async getRecentFoods(userId: string): Promise<CatalogFood[]> {
    return (await foodRecords.getMany(await foodRecords.recentIds(userId))).map(toCatalogFood);
  },

  async setFavourite(userId: string, foodId: string, favourite: boolean): Promise<void> {
    await (favourite ? foodRecords.addFavourite(userId, foodId) : foodRecords.removeFavourite(userId, foodId));
  },

  async addMeal(userId: string, draft: MealDraft): Promise<string> {
    return mealRecords.create(
      userId,
      { meal_type: draft.type, local_date: draft.date, eaten_at: eatenAtFor(draft.date), source: "manual" },
      toItemRecords(draft.items),
    );
  },

  async updateMeal(id: string, changes: Pick<MealDraft, "type" | "items">): Promise<void> {
    const records = toItemRecords(changes.items);
    await mealRecords.update(id, { meal_type: changes.type });
    await mealRecords.replaceItems(id, records);
  },

  async deleteMeal(id: string): Promise<void> {
    await mealRecords.remove(id);
  },
};
