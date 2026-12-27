import type { Tables } from "../database.types";
import { db, done, escapeLike, maybe, rows } from "./shared";

export type FoodServingRow = Pick<Tables<"food_servings">, "label" | "grams" | "position">;
export type FoodRow = Tables<"food_items"> & { food_servings: FoodServingRow[] };

const WITH_SERVINGS = "*, food_servings(label, grams, position)";

/**
 * The shared food catalog: readable by any signed-in person, editable only by
 * administrators. Nutrition columns are per 100 g. Favourites are each person's own.
 */
export const foodRecords = {
  /** Matches the name, alternative names and Urdu / Roman Urdu names; `category` narrows it. */
  async search(query: string, category: string | null = null, limit = 60): Promise<FoodRow[]> {
    let request = db().from("food_items").select(WITH_SERVINGS).eq("is_active", true).order("name").limit(limit);
    const text = query.trim().toLowerCase().slice(0, 60);
    if (text) request = request.ilike("search_text", `%${escapeLike(text)}%`);
    if (category) request = request.eq("category", category);
    return rows(await request, "Searching foods");
  },

  async get(id: string): Promise<FoodRow | null> {
    return maybe(await db().from("food_items").select(WITH_SERVINGS).eq("id", id).maybeSingle(), "Loading the food");
  },

  /** The foods with these ids, in the order given. */
  async getMany(ids: string[]): Promise<FoodRow[]> {
    if (ids.length === 0) return [];
    const found = rows(
      await db().from("food_items").select(WITH_SERVINGS).in("id", ids).eq("is_active", true),
      "Loading foods",
    );
    const byId = new Map(found.map((food) => [food.id, food]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  },

  /** Newest favourite first. */
  async favouriteIds(userId: string): Promise<string[]> {
    const list = rows(
      await db()
        .from("favorite_foods")
        .select("food_item_id")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      "Loading your favourites",
    );
    return list.map((row) => row.food_item_id);
  },

  async addFavourite(userId: string, foodId: string): Promise<void> {
    done(
      await db()
        .from("favorite_foods")
        .upsert({ user_id: userId, food_item_id: foodId }, { onConflict: "user_id,food_item_id", ignoreDuplicates: true }),
      "Saving the favourite",
    );
  },

  async removeFavourite(userId: string, foodId: string): Promise<void> {
    done(
      await db().from("favorite_foods").delete().eq("user_id", userId).eq("food_item_id", foodId),
      "Removing the favourite",
    );
  },

  /** Foods from the person's latest meal entries, most recent first, each once. */
  async recentIds(userId: string, limit = 12): Promise<string[]> {
    const list = rows(
      await db()
        .from("meal_items")
        .select("food_item_id, created_at, meals!inner(user_id)")
        .eq("meals.user_id", userId)
        .not("food_item_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(80),
      "Loading recent foods",
    );
    const ids: string[] = [];
    for (const row of list) {
      if (row.food_item_id && !ids.includes(row.food_item_id)) ids.push(row.food_item_id);
      if (ids.length === limit) break;
    }
    return ids;
  },
};
