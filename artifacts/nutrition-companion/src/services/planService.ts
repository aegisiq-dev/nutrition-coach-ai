import { sampleWeekPlan } from "@/data/sample";
import type { DayPlan, Sourced } from "@/models";

import { isSupabaseConfigured } from "./config";
import { NotConnectedError } from "./errors";

export const planService = {
  async getWeekPlan(): Promise<Sourced<DayPlan[]>> {
    if (isSupabaseConfigured) throw new NotConnectedError("Your diet plan");
    return { data: sampleWeekPlan(), source: "sample" };
  },
};
