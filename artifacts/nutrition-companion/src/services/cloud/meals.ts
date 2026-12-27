import type { Tables, TablesInsert, TablesUpdate } from "../database.types";
import { db, done, maybe, one, rows } from "./shared";

export type MealItemRow = Tables<"meal_items">;
export type MealRow = Tables<"meals"> & { meal_items: MealItemRow[] };
export type DailyTotalsRow = Tables<"daily_nutrition_totals">;
export type NewMeal = Omit<TablesInsert<"meals">, "user_id" | "id">;
export type NewMealItem = Omit<TablesInsert<"meal_items">, "meal_id" | "id">;

const WITH_ITEMS = "*, meal_items(*)";

export const mealRecords = {
  async listForDate(userId: string, localDate: string): Promise<MealRow[]> {
    return rows(
      await db().from("meals").select(WITH_ITEMS).eq("user_id", userId).eq("local_date", localDate).order("eaten_at"),
      "Loading the day's meals",
    );
  },

  async listRecent(userId: string, limit: number): Promise<MealRow[]> {
    return rows(
      await db().from("meals").select(WITH_ITEMS).eq("user_id", userId).order("eaten_at", { ascending: false }).limit(limit),
      "Loading recent meals",
    );
  },

  async get(mealId: string): Promise<MealRow | null> {
    return maybe(await db().from("meals").select(WITH_ITEMS).eq("id", mealId).maybeSingle(), "Loading the meal");
  },

  /** Saves the meal and its foods; if the foods cannot be saved the empty meal is removed again. */
  async create(userId: string, meal: NewMeal, items: NewMealItem[]): Promise<string> {
    const created = one(
      await db().from("meals").insert({ ...meal, user_id: userId }).select("id").single(),
      "Saving the meal",
    );
    try {
      await mealRecords.replaceItems(created.id, items);
    } catch (error) {
      await db().from("meals").delete().eq("id", created.id);
      throw error;
    }
    return created.id;
  },

  async update(mealId: string, changes: Omit<TablesUpdate<"meals">, "user_id" | "id">): Promise<void> {
    done(await db().from("meals").update(changes).eq("id", mealId), "Updating the meal");
  },

  /** The new foods are saved before the old ones are removed, so a failed save never empties the meal. */
  async replaceItems(mealId: string, items: NewMealItem[]): Promise<void> {
    const old = rows(await db().from("meal_items").select("id").eq("meal_id", mealId), "Updating the meal's foods");
    if (items.length) {
      const records = items.map((item, position) => ({ ...item, meal_id: mealId, position }));
      done(await db().from("meal_items").insert(records), "Saving the meal's foods");
    }
    if (old.length) {
      done(
        await db().from("meal_items").delete().in("id", old.map((row) => row.id)),
        "Updating the meal's foods",
      );
    }
  },

  /** Its foods and photo records go with it. */
  async remove(mealId: string): Promise<void> {
    done(await db().from("meals").delete().eq("id", mealId), "Deleting the meal");
  },

  /** Calories and macros eaten per day, added up by the database. Dates are local YYYY-MM-DD, inclusive. */
  async dailyTotals(userId: string, from: string, to: string): Promise<DailyTotalsRow[]> {
    return rows(
      await db()
        .from("daily_nutrition_totals")
        .select("*")
        .eq("user_id", userId)
        .gte("local_date", from)
        .lte("local_date", to)
        .order("local_date"),
      "Loading daily totals",
    );
  },
};
