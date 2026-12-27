import { useQuery } from "@tanstack/react-query";

import { nutritionService } from "@/services/nutritionService";
import { planService } from "@/services/planService";
import { progressService } from "@/services/progressService";

export const queryKeys = {
  daySummary: (dateKey: string) => ["day-summary", dateKey] as const,
  mealHistory: ["meal-history"] as const,
  weekPlan: ["week-plan"] as const,
  progress: ["progress"] as const,
};

export function useDaySummary(dateKey: string) {
  return useQuery({
    queryKey: queryKeys.daySummary(dateKey),
    queryFn: () => nutritionService.getDaySummary(dateKey),
  });
}

export function useMealHistory() {
  return useQuery({ queryKey: queryKeys.mealHistory, queryFn: () => nutritionService.getMealHistory() });
}

export function useWeekPlan() {
  return useQuery({ queryKey: queryKeys.weekPlan, queryFn: () => planService.getWeekPlan() });
}

export function useProgressOverview() {
  return useQuery({ queryKey: queryKeys.progress, queryFn: () => progressService.getOverview() });
}
