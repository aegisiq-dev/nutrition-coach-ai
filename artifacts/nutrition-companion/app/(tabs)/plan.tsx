import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { MealTypeIcon } from "@/components/nutrition";
import {
  AppText,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  SampleDataBadge,
  Screen,
  SectionHeader,
} from "@/components/ui";
import { useWeekPlan } from "@/hooks/queries";
import { formatLongDate, formatWeekday, fromDateKey } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import { MEAL_LABELS } from "@/models";
import { errorMessage } from "@/services/errors";
import { colors, radius, spacing } from "@/theme";

export default function DietPlanScreen() {
  const { data, isPending, isError, error, refetch, isRefetching } = useWeekPlan();
  const [selected, setSelected] = useState(0);
  const days = data?.data ?? [];
  const day = days[Math.min(selected, days.length - 1)];

  return (
    <Screen title="Diet Plan" subtitle="Your meals for the week ahead." refreshing={isRefetching} onRefresh={refetch}>
      {isPending ? (
        <LoadingState label="Loading your plan…" />
      ) : isError ? (
        <ErrorState title="Couldn't load your plan" message={errorMessage(error)} onRetry={refetch} />
      ) : !day ? (
        <EmptyState
          icon="calendar"
          title="No plan yet"
          message="Once your goals are set, a personalised weekly plan will appear here."
        />
      ) : (
        <>
          {data.source === "sample" ? <SampleDataBadge /> : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.week}>
            {days.map((d, i) => {
              const date = fromDateKey(d.date);
              const active = d.date === day.date;
              return (
                <Pressable
                  key={d.date}
                  onPress={() => setSelected(i)}
                  accessibilityRole="button"
                  accessibilityLabel={formatLongDate(date)}
                  accessibilityState={{ selected: active }}
                  style={[styles.day, active && styles.dayActive]}
                >
                  <AppText variant="caption" color={active ? "onPrimaryMuted" : "textMuted"}>
                    {formatWeekday(date)}
                  </AppText>
                  <AppText variant="heading" color={active ? "onPrimary" : "text"}>
                    {date.getDate()}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>

          <SectionHeader
            title={formatLongDate(fromDateKey(day.date))}
            right={
              <AppText variant="label" color="forest">
                {formatNumber(day.meals.reduce((sum, m) => sum + m.calories, 0))} kcal
              </AppText>
            }
          />

          {day.meals.map((meal) => (
            <Card key={meal.type} style={styles.meal}>
              <MealTypeIcon type={meal.type} />
              <View style={styles.flex}>
                <AppText variant="overline" color="textSubtle">
                  {MEAL_LABELS[meal.type]}
                </AppText>
                <AppText variant="heading">{meal.title}</AppText>
                <AppText variant="label" color="textMuted" style={styles.description}>
                  {meal.description}
                </AppText>
              </View>
              <AppText variant="label" color="textMuted">
                {formatNumber(meal.calories)} kcal
              </AppText>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  week: { gap: spacing.sm, paddingVertical: spacing.xs },
  day: {
    width: 54,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: "center",
    gap: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  meal: { flexDirection: "row", gap: spacing.md, padding: spacing.lg },
  flex: { flex: 1 },
  description: { fontFamily: "Inter_400Regular", marginTop: 2 },
});
