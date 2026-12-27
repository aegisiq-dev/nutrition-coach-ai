import type { Tables } from "../database.types";
import { db, escapeLike, maybe, rows } from "./shared";

export type FoodRow = Tables<"food_items">;

/** The shared food reference list: readable by any signed-in person, editable only by administrators. */
export const foodRecords = {
  async search(query: string, limit = 30): Promise<FoodRow[]> {
    let request = db().from("food_items").select("*").eq("is_active", true).order("name").limit(limit);
    const text = query.trim().slice(0, 60);
    if (text) request = request.ilike("name", `%${escapeLike(text)}%`);
    return rows(await request, "Searching foods");
  },

  async get(id: string): Promise<FoodRow | null> {
    return maybe(await db().from("food_items").select("*").eq("id", id).maybeSingle(), "Loading the food");
  },
};
