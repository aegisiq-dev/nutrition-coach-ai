import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { macroTargetsFromCalories } from "@/lib/nutrition";
import type { DaySummary, MealDraft, PlannedMeal } from "@/models";
import { nutritionService } from "@/services/nutritionService";
import { planService } from "@/services/planService";
import { progressService } from "@/services/progressService";
import { useProfileStore } from "@/store/useProfileStore";

export const queryKeys = {
  meals: ["meals"] as const,
  mealsForDate: (dateKey: string) => ["meals", "date", dateKey] as const,
  recentMeals: (limit: number) => ["meals", "recent", limit] as const,
  meal: (id: string) => ["meals", "one", id] as const,
  foods: (query: string) => ["foods", query] as const,
  weekPlan: ["plan", "week"] as const,
  planAlternatives: (mealId: string, title: string) => ["plan", "alternatives", mealId, title] as const,
  progress: ["progress"] as const,
};

/** Calorie and macro targets from the profile's daily calorie target. */
export function useDailyTargets() {
  const calories = useProfileStore((s) => s.profile.dailyCalorieTarget);
  return useMemo(() => macroTargetsFromCalories(calories), [calories]);
}

/** A day's meals joined with the profile's targets. */
export function useDaySummary(dateKey: string) {
  const targets = useDailyTargets();
  const query = useQuery({
    queryKey: queryKeys.mealsForDate(dateKey),
    queryFn: () => nutritionService.getMealsForDate(dateKey),
  });
  const summary = useMemo<DaySummary | undefined>(
    () => (query.data ? { date: dateKey, targets, meals: query.data.data } : undefined),
    [query.data, dateKey, targets],
  );
  return { ...query, summary, source: query.data?.source };
}

export function useRecentMeals(limit: number) {
  return useQuery({ queryKey: queryKeys.recentMeals(limit), queryFn: () => nutritionService.getRecentMeals(limit) });
}

export function useMeal(id: string) {
  return useQuery({ queryKey: queryKeys.meal(id), queryFn: () => nutritionService.getMeal(id) });
}

export function useFoodSearch(query: string) {
  return useQuery({ queryKey: queryKeys.foods(query), queryFn: () => nutritionService.searchFoods(query) });
}

export function useAddMeal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (draft: MealDraft) => nutritionService.addMeal(draft),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.meals }),
  });
}

export function useUpdateMeal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...changes }: { id: string } & Pick<MealDraft, "type" | "items">) =>
      nutritionService.updateMeal(id, changes),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.meals }),
  });
}

export function useDeleteMeal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => nutritionService.deleteMeal(id),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.meals }),
  });
}

export function useWeekPlan() {
  return useQuery({ queryKey: queryKeys.weekPlan, queryFn: () => planService.getWeekPlan() });
}

export function usePlanAlternatives(meal: PlannedMeal | null) {
  return useQuery({
    queryKey: queryKeys.planAlternatives(meal?.id ?? "", meal?.title ?? ""),
    queryFn: () => planService.getAlternatives(meal!),
    enabled: meal !== null,
  });
}

export function useReplacePlannedMeal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ mealId, replacement }: { mealId: string; replacement: Omit<PlannedMeal, "id"> }) =>
      planService.replaceMeal(mealId, replacement),
    onSuccess: () => client.invalidateQueries({ queryKey: ["plan"] }),
  });
}

export function useProgressOverview() {
  return useQuery({ queryKey: queryKeys.progress, queryFn: () => progressService.getOverview() });
}
