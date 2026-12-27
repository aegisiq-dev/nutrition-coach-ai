import { useRouter } from "expo-router";
import { Fragment } from "react";

import { MealCard } from "@/components/nutrition";
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  SampleDataBadge,
  Screen,
  SectionHeader,
} from "@/components/ui";
import { useMealHistory } from "@/hooks/queries";
import { relativeDayLabel, toDateKey } from "@/lib/date";
import type { MealEntry } from "@/models";
import { errorMessage } from "@/services/errors";

function groupByDay(meals: MealEntry[]): [string, MealEntry[]][] {
  const groups = new Map<string, MealEntry[]>();
  for (const meal of meals) {
    const key = toDateKey(new Date(meal.loggedAt));
    groups.set(key, [...(groups.get(key) ?? []), meal]);
  }
  return [...groups.entries()];
}

export default function MealsScreen() {
  const router = useRouter();
  const { data, isPending, isError, error, refetch, isRefetching } = useMealHistory();
  const openLogMeal = () => router.push("/log-meal");

  return (
    <Screen title="Meals" subtitle="Everything you've logged, newest first." refreshing={isRefetching} onRefresh={refetch}>
      <Button label="Log a meal" icon="plus" fullWidth onPress={openLogMeal} />

      {isPending ? (
        <LoadingState label="Loading your meals…" />
      ) : isError ? (
        <ErrorState title="Couldn't load your meals" message={errorMessage(error)} onRetry={refetch} />
      ) : data.data.length === 0 ? (
        <EmptyState
          icon="book-open"
          title="No meals yet"
          message="Your logged meals will appear here, grouped by day."
          actionLabel="Log your first meal"
          onAction={openLogMeal}
        />
      ) : (
        <>
          {data.source === "sample" ? <SampleDataBadge /> : null}
          {groupByDay(data.data).map(([day, meals]) => (
            <Fragment key={day}>
              <SectionHeader title={relativeDayLabel(day)} />
              {meals.map((meal) => (
                <MealCard key={meal.id} meal={meal} />
              ))}
            </Fragment>
          ))}
        </>
      )}
    </Screen>
  );
}
