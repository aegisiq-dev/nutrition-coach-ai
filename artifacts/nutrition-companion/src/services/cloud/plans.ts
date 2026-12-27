import type { Tables, TablesUpdate } from "../database.types";
import { db, unwrap } from "./shared";

export type PlanMealRow = Tables<"diet_plan_meals">;
export type PlanRow = Tables<"diet_plans"> & { diet_plan_meals: PlanMealRow[] };

export const dietPlanRecords = {
  /** The person's one active plan with its meals, or null. */
  async getActive(userId: string): Promise<PlanRow | null> {
    return unwrap(
      await db()
        .from("diet_plans")
        .select("*, diet_plan_meals(*)")
        .eq("user_id", userId)
        .eq("status", "active")
        .order("plan_date", { referencedTable: "diet_plan_meals" })
        .order("position", { referencedTable: "diet_plan_meals" })
        .maybeSingle(),
      "Loading your plan",
    );
  },

  /** Swaps one planned meal for another suggestion. */
  async replaceMeal(planMealId: string, changes: Omit<TablesUpdate<"diet_plan_meals">, "id" | "plan_id">): Promise<void> {
    unwrap(await db().from("diet_plan_meals").update(changes).eq("id", planMealId), "Changing the planned meal");
  },

  async archive(planId: string): Promise<void> {
    unwrap(await db().from("diet_plans").update({ status: "archived" }).eq("id", planId), "Archiving the plan");
  },
};
