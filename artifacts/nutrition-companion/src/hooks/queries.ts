import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { toDateKey } from "@/lib/date";
import { macroTargetsFromCalories } from "@/lib/nutrition";
import type { CatalogFood, DaySummary, FoodCategory, MealDraft, PlannedMeal } from "@/models";
import { nutritionService } from "@/services/nutritionService";
import { planService } from "@/services/planService";
import { progressService } from "@/services/progressService";
import { useAuthStore } from "@/store/useAuthStore";

import { useProfile } from "./account";

const useUserId = () => useAuthStore((s) => s.user?.id);
const needUser = (userId: string | undefined): string => {
  if (!userId) throw new Error("Sign in to use your food diary.");
  return userId;
};

export const queryKeys = {
  meals: ["meals"] as const,
  mealsForDate: (userId: string | undefined, dateKey: string) => ["meals", userId, "date", dateKey] as const,
  recentMeals: (userId: string | undefined, limit: number) => ["meals", userId, "recent", limit] as const,
  meal: (id: string) => ["meals", "one", id] as const,
  foods: ["foods"] as const,
  foodSearch: (query: string, category: FoodCategory | null) => ["foods", "search", query, category] as const,
  food: (id: string) => ["foods", "one", id] as const,
  favouriteFoods: (userId: string | undefined) => ["foods", "favourites", userId] as const,
  recentFoods: (userId: string | undefined) => ["foods", "recent", userId] as const,
  weekPlan: ["plan", "week"] as const,
  planAlternatives: (mealId: string, title: string) => ["plan", "alternatives", mealId, title] as const,
  progress: ["progress"] as const,
  progressOverview: (userId: string | undefined, today: string, target: number) => ["progress", userId, today, target] as const,
  water: (userId: string | undefined, dateKey: string) => ["progress", userId, "water", dateKey] as const,
};

/** Calorie and macro targets from the profile's daily calorie target. */
export function useDailyTargets() {
  const calories = useProfile().profile.dailyCalorieTarget;
  return useMemo(() => macroTargetsFromCalories(calories), [calories]);
}

/** A day's saved meals joined with the profile's targets. */
export function useDaySummary(dateKey: string) {
  const userId = useUserId();
  const targets = useDailyTargets();
  const query = useQuery({
    queryKey: queryKeys.mealsForDate(userId, dateKey),
    queryFn: () => nutritionService.getMealsForDate(needUser(userId), dateKey),
    enabled: !!userId,
  });
  const summary = useMemo<DaySummary | undefined>(
    () => (query.data ? { date: dateKey, targets, meals: query.data.data } : undefined),
    [query.data, dateKey, targets],
  );
  return { ...query, summary, source: query.data?.source };
}

export function useRecentMeals(limit: number) {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.recentMeals(userId, limit),
    queryFn: () => nutritionService.getRecentMeals(needUser(userId), limit),
    enabled: !!userId,
  });
}

export function useMeal(id: string) {
  return useQuery({ queryKey: queryKeys.meal(id), queryFn: () => nutritionService.getMeal(id) });
}

export function useFoodSearch(query: string, category: FoodCategory | null) {
  const text = query.trim();
  return useQuery({
    queryKey: queryKeys.foodSearch(text, category),
    queryFn: () => nutritionService.searchFoods({ query: text, category }),
    placeholderData: (previous) => previous,
    staleTime: 5 * 60_000,
  });
}

/** One food with all its servings; skipped when there is no catalog food to load. */
export function useFood(id: string | null) {
  return useQuery({
    queryKey: queryKeys.food(id ?? ""),
    queryFn: () => nutritionService.getFood(id!),
    enabled: id !== null,
    staleTime: 5 * 60_000,
  });
}

export function useFavouriteFoods() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.favouriteFoods(userId),
    queryFn: () => nutritionService.getFavouriteFoods(needUser(userId)),
    enabled: !!userId,
  });
}

/** Foods from the person's latest meals. */
export function useRecentFoods() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.recentFoods(userId),
    queryFn: () => nutritionService.getRecentFoods(needUser(userId)),
    enabled: !!userId,
  });
}

/** Adds or removes a favourite, showing it at once and rolling back if the save fails. */
export function useToggleFavourite() {
  const userId = useUserId();
  const client = useQueryClient();
  const key = queryKeys.favouriteFoods(userId);
  return useMutation({
    mutationFn: ({ food, favourite }: { food: CatalogFood; favourite: boolean }) =>
      nutritionService.setFavourite(needUser(userId), food.id, favourite),
    onMutate: async ({ food, favourite }) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<CatalogFood[]>(key);
      const rest = (previous ?? []).filter((f) => f.id !== food.id);
      client.setQueryData<CatalogFood[]>(key, favourite ? [food, ...rest] : rest);
      return { previous };
    },
    onError: (_error, _input, context) => client.setQueryData(key, context?.previous),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}

/** Everything that depends on the diary: the day, recent meals, recent foods and progress. */
function useRefreshDiary() {
  const client = useQueryClient();
  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.meals }),
      client.invalidateQueries({ queryKey: queryKeys.progress }),
      client.invalidateQueries({ queryKey: ["foods", "recent"] }),
    ]);
}

export function useAddMeal() {
  const userId = useUserId();
  const refresh = useRefreshDiary();
  return useMutation({
    mutationFn: (draft: MealDraft) => nutritionService.addMeal(needUser(userId), draft),
    onSuccess: refresh,
  });
}

export function useUpdateMeal() {
  const refresh = useRefreshDiary();
  return useMutation({
    mutationFn: ({ id, ...changes }: { id: string } & Pick<MealDraft, "type" | "items">) =>
      nutritionService.updateMeal(id, changes),
    onSettled: refresh,
  });
}

export function useDeleteMeal() {
  const refresh = useRefreshDiary();
  return useMutation({
    mutationFn: (id: string) => nutritionService.deleteMeal(id),
    onSuccess: refresh,
  });
}

/** Glasses of water for a day, saved with the day's progress. */
export function useWater(dateKey: string) {
  const userId = useUserId();
  const client = useQueryClient();
  const key = queryKeys.water(userId, dateKey);
  const query = useQuery({
    queryKey: key,
    queryFn: () => progressService.getGlasses(needUser(userId), dateKey),
    enabled: !!userId,
  });
  const save = useMutation({
    mutationFn: (glasses: number) => progressService.setGlasses(needUser(userId), dateKey, glasses),
    onMutate: async (glasses) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<number>(key);
      client.setQueryData(key, glasses);
      return { previous };
    },
    onError: (_error, _glasses, context) => client.setQueryData(key, context?.previous),
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.progress }),
  });
  return { glasses: query.data ?? 0, setGlasses: save.mutate, error: save.error };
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
  const userId = useUserId();
  const { dailyCalorieTarget, weightKg } = useProfile().profile;
  const today = toDateKey(new Date());
  return useQuery({
    queryKey: queryKeys.progressOverview(userId, today, dailyCalorieTarget),
    queryFn: () => progressService.getOverview(needUser(userId), today, dailyCalorieTarget, weightKg),
    enabled: !!userId,
  });
}
