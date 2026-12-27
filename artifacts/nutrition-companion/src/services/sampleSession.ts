import { sampleWeekPlan } from "@/data/sample";
import type { DayPlan } from "@/models";

/**
 * The demonstration diet plan for this app session. Plans are not saved yet,
 * so swaps change this copy only, in memory, and are gone when the app closes.
 */
let plan: DayPlan[] | null = null;

export const sampleSession = {
  getPlan(): DayPlan[] {
    plan ??= sampleWeekPlan();
    return plan;
  },
  setPlan(next: DayPlan[]) {
    plan = next;
  },
};
