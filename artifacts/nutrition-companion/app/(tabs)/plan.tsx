import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { FoodImage, MacroProgress, PlanMealCard } from "@/components/nutrition";
import {
  AppText,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  ProgressBar,
  SampleDataBadge,
  Screen,
  SectionHeader,
  SegmentedControl,
  Sheet,
} from "@/components/ui";
import { useDailyTargets, usePlanAlternatives, useReplacePlannedMeal, useWeekPlan } from "@/hooks/queries";
import { formatLongDate, formatWeekday, fromDateKey, relativeDayLabel } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import { progressRatio, sumMacros } from "@/lib/nutrition";
import { MEAL_LABELS, type PlannedMeal } from "@/models";
import { errorMessage } from "@/services/errors";
import { colors, fonts, radius, spacing } from "@/theme";

type View_ = "day" | "week";
const VIEWS = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
] as const;

export default function DietPlanScreen() {
  const { data, isPending, isError, error, refetch, isRefetching } = useWeekPlan();
  const targets = useDailyTargets();
  const [view, setView] = useState<View_>("day");
  const [selected, setSelected] = useState(0);
  const [swapping, setSwapping] = useState<PlannedMeal | null>(null);
  const alternatives = usePlanAlternatives(swapping);
  const replaceMeal = useReplacePlannedMeal();

  const days = data?.data ?? [];
  const day = days[Math.min(selected, days.length - 1)];
  const dayTotals = day ? sumMacros(day.meals.map((meal) => meal.macros)) : null;

  return (
    <Screen title="Diet Plan" refreshing={isRefetching} onRefresh={refetch}>
      <SegmentedControl options={VIEWS} value={view} onChange={setView} />

      {isPending ? (
        <LoadingState label="Loading your plan…" />
      ) : isError ? (
        <ErrorState title="Couldn't load your plan" message={errorMessage(error)} onRetry={refetch} />
      ) : !day || !dayTotals ? (
        <EmptyState
          icon="calendar"
          title="No plan yet"
          message="Once your goals are set, a personalised weekly plan will appear here."
        />
      ) : view === "day" ? (
        <>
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

          <Card style={styles.targets}>
            <View style={styles.targetsTop}>
              <View style={styles.flex}>
                <AppText variant="overline" color="textSubtle">
                  {relativeDayLabel(day.date)}'s plan
                </AppText>
                <AppText variant="label" color="textMuted">
                  <AppText variant="title">{formatNumber(dayTotals.calories)}</AppText> of {formatNumber(targets.calories)} kcal
                  target
                </AppText>
              </View>
              {data.source === "sample" ? <SampleDataBadge /> : null}
            </View>
            <ProgressBar progress={progressRatio(dayTotals.calories, targets.calories)} />
            <MacroProgress value={dayTotals} target={targets} />
          </Card>

          {day.meals.map((meal) => (
            <PlanMealCard key={meal.id} meal={meal} onSwap={() => setSwapping(meal)} />
          ))}
        </>
      ) : (
        <>
          {data.source === "sample" ? <SampleDataBadge /> : null}
          {days.map((d, i) => {
            const totals = sumMacros(d.meals.map((meal) => meal.macros));
            return (
              <Pressable
                key={d.date}
                onPress={() => {
                  setSelected(i);
                  setView("day");
                }}
                accessibilityRole="button"
                accessibilityLabel={`${formatLongDate(fromDateKey(d.date))}, ${formatNumber(totals.calories)} kilocalories planned. Open day`}
              >
                <Card style={styles.weekCard}>
                  <SectionHeader
                    title={relativeDayLabel(d.date)}
                    right={
                      <AppText variant="label" color="forest">
                        {formatNumber(totals.calories)} kcal
                      </AppText>
                    }
                  />
                  <View style={styles.thumbs}>
                    {d.meals.map((meal) => (
                      <FoodImage key={meal.id} image={meal.image} label={meal.title} size={44} />
                    ))}
                  </View>
                  {d.meals.map((meal) => (
                    <AppText key={meal.id} variant="label" style={styles.regular} numberOfLines={1}>
                      <AppText variant="label" color="textMuted">
                        {MEAL_LABELS[meal.type]}
                        {"  "}
                      </AppText>
                      {meal.title}
                    </AppText>
                  ))}
                </Card>
              </Pressable>
            );
          })}
        </>
      )}

      <Sheet
        visible={swapping !== null}
        title={swapping ? `Swap ${MEAL_LABELS[swapping.type].toLowerCase()}` : ""}
        subtitle={swapping ? `Instead of ${swapping.title}` : undefined}
        onClose={() => setSwapping(null)}
      >
        {alternatives.isPending ? (
          <LoadingState label="Finding alternatives…" />
        ) : alternatives.isError ? (
          <ErrorState title="Couldn't load alternatives" message={errorMessage(alternatives.error)} onRetry={alternatives.refetch} />
        ) : alternatives.data.data.length === 0 ? (
          <EmptyState icon="repeat" title="No alternatives for this meal yet" />
        ) : (
          alternatives.data.data.map((option) => (
            <Pressable
              key={option.title}
              accessibilityRole="button"
              accessibilityLabel={`Use ${option.title}, ${formatNumber(option.macros.calories)} kilocalories`}
              onPress={() => {
                if (!swapping) return;
                replaceMeal.mutate({ mealId: swapping.id, replacement: option });
                setSwapping(null);
              }}
              style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
            >
              <FoodImage image={option.image} label={option.title} size={60} />
              <View style={styles.flex}>
                <AppText variant="bodyMedium">{option.title}</AppText>
                <AppText variant="caption" color="textMuted">
                  {option.portion}
                </AppText>
              </View>
              <AppText variant="label" color="forest">
                {formatNumber(option.macros.calories)} kcal
              </AppText>
            </Pressable>
          ))
        )}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  week: { gap: spacing.sm, paddingVertical: spacing.xs },
  day: {
    width: 54,
    minHeight: 64,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  targets: { gap: spacing.md },
  targetsTop: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  flex: { flex: 1 },
  weekCard: { gap: spacing.sm, padding: spacing.lg },
  thumbs: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.xs },
  regular: { fontFamily: fonts.body },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  optionPressed: { backgroundColor: colors.mintSoft },
});
