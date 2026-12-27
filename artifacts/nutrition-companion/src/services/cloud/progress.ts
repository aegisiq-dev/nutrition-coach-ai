import type { Tables, TablesInsert } from "../database.types";
import { db, done, maybe, rows } from "./shared";

export type DailyProgressRow = Tables<"daily_progress">;
export type WeightRow = Tables<"weight_history">;
export type DailyProgressChanges = Omit<TablesInsert<"daily_progress">, "id" | "user_id" | "progress_date">;

/** Dates are local YYYY-MM-DD. Water is millilitres, weight kilograms. */
export const progressRecords = {
  async getDay(userId: string, date: string): Promise<DailyProgressRow | null> {
    return maybe(
      await db().from("daily_progress").select("*").eq("user_id", userId).eq("progress_date", date).maybeSingle(),
      "Loading the day",
    );
  },

  async listDays(userId: string, from: string, to: string): Promise<DailyProgressRow[]> {
    return rows(
      await db()
        .from("daily_progress")
        .select("*")
        .eq("user_id", userId)
        .gte("progress_date", from)
        .lte("progress_date", to)
        .order("progress_date"),
      "Loading your progress",
    );
  },

  /** One row per person per day: creates it or updates the given fields. */
  async saveDay(userId: string, date: string, changes: DailyProgressChanges): Promise<void> {
    done(
      await db()
        .from("daily_progress")
        .upsert({ ...changes, user_id: userId, progress_date: date }, { onConflict: "user_id,progress_date" }),
      "Saving the day",
    );
  },

  async listWeights(userId: string, from: string): Promise<WeightRow[]> {
    return rows(
      await db().from("weight_history").select("*").eq("user_id", userId).gte("measured_on", from).order("measured_on"),
      "Loading your weight history",
    );
  },

  /** One weigh-in per day; the newest one also becomes the profile's current weight. */
  async saveWeight(userId: string, date: string, weightKg: number): Promise<void> {
    done(
      await db()
        .from("weight_history")
        .upsert({ user_id: userId, measured_on: date, weight_kg: weightKg }, { onConflict: "user_id,measured_on" }),
      "Saving your weight",
    );
  },

  async removeWeight(id: string): Promise<void> {
    done(await db().from("weight_history").delete().eq("id", id), "Deleting the weigh-in");
  },
};
