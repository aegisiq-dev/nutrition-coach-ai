import { StyleSheet, View } from "react-native";

import { CalorieBars, HabitGrid, MacroTrendBars, WeightChart } from "@/components/nutrition";
import {
  AppText,
  Card,
  EmptyState,
  ErrorState,
  FadeIn,
  LoadingState,
  ProgressRing,
  SampleDataBadge,
  Screen,
} from "@/components/ui";
import { useProfile } from "@/hooks/account";
import { useDailyTargets, useProgressOverview } from "@/hooks/queries";
import { formatShortDate, fromDateKey } from "@/lib/date";
import { convertWeight, formatNumber, formatWeight } from "@/lib/format";
import { goalCompletion } from "@/lib/nutrition";
import type { ProgressOverview, WeightUnit } from "@/models";
import { errorMessage } from "@/services/errors";
import { colors, spacing } from "@/theme";

export default function ProgressScreen() {
  const { data, isPending, isError, error, refetch, isRefetching } = useProgressOverview();
  const overview = data?.data;

  return (
    <Screen title="Progress" refreshing={isRefetching} onRefresh={refetch}>
      {isPending ? (
        <LoadingState label="Loading your progress…" />
      ) : isError || !overview ? (
        <ErrorState title="Couldn't load your progress" message={errorMessage(error)} onRetry={refetch} />
      ) : overview.weights.length === 0 ? (
        <EmptyState
          icon="trending-up"
          title="No progress yet"
          message="Add your first weigh-in and log a few meals to see trends here."
        />
      ) : (
        <FadeIn style={styles.stack}>
          {data.source === "sample" ? <SampleDataBadge /> : null}
          <ProgressContent overview={overview} />
        </FadeIn>
      )}
    </Screen>
  );
}

function signed(value: number, unit: WeightUnit): string {
  const converted = convertWeight(value, unit);
  return `${converted > 0 ? "+" : ""}${converted.toFixed(1)} ${unit}`;
}

function ProgressContent({ overview }: { overview: ProgressOverview }) {
  const { weightUnit: unit, targetWeightKg: targetKg } = useProfile().profile;
  const targets = useDailyTargets();

  const startKg = overview.weights[0].weightKg;
  const latestKg = overview.weights[overview.weights.length - 1].weightKg;
  const completion = goalCompletion(startKg, latestKg, targetKg);
  const logged = overview.week.filter((d) => d.mealsLogged);
  const average = logged.reduce((sum, d) => sum + d.calories, 0) / (logged.length || 1);

  const habits = [
    { label: "Meals logged", days: overview.week.map((d) => d.mealsLogged) },
    { label: "Within calories", days: overview.week.map((d) => d.calories <= d.target) },
    { label: "Water goal", days: overview.week.map((d) => d.waterGoalMet) },
  ];
  const habitTotal = habits.reduce((sum, h) => sum + h.days.length, 0);
  const habitDone = habits.reduce((sum, h) => sum + h.days.filter(Boolean).length, 0);

  return (
    <>
      <Card style={styles.goal}>
        <ProgressRing progress={completion} size={104} strokeWidth={10}>
          <AppText variant="title" color="forest">
            {Math.round(completion * 100)}%
          </AppText>
        </ProgressRing>
        <View style={styles.flex}>
          <AppText variant="overline" color="textSubtle">
            Goal
          </AppText>
          <AppText variant="heading">
            {formatWeight(Math.abs(latestKg - startKg), unit)} of {formatWeight(Math.abs(targetKg - startKg), unit)}
          </AppText>
          <AppText variant="label" color="textMuted">
            Started at {formatWeight(startKg, unit)}, aiming for {formatWeight(targetKg, unit)}
          </AppText>
        </View>
      </Card>

      <View style={styles.stats}>
        <Stat label="Current" value={formatWeight(latestKg, unit)} />
        <Stat label="Change" value={signed(latestKg - startKg, unit)} />
        <Stat label="Streak" value={`${overview.loggingStreakDays} days`} />
      </View>

      <Card style={styles.card}>
        <AppText variant="heading">Weight</AppText>
        <WeightChart entries={overview.weights} unit={unit} />
      </Card>

      <Card style={styles.card}>
        <View>
          <AppText variant="heading">Calorie intake</AppText>
          <AppText variant="caption" color="textMuted">
            {logged.length
              ? `Average ${formatNumber(average)} kcal on the ${logged.length} ${logged.length === 1 ? "day" : "days"} you logged`
              : "No meals logged in the last 7 days"}{" "}
            · dashed line is your target
          </AppText>
        </View>
        <CalorieBars days={overview.week} />
      </Card>

      <Card style={styles.card}>
        <View>
          <AppText variant="heading">Macronutrient trends</AppText>
          <AppText variant="caption" color="textMuted">
            Where each day's calories came from, with 7-day averages
          </AppText>
        </View>
        <MacroTrendBars days={overview.week} targets={targets} />
      </Card>

      <Card style={styles.card}>
        <AppText variant="heading">Weekly summaries</AppText>
        <View>
          {[...overview.weeklySummaries].reverse().map((week, index) => (
            <View key={week.weekStart} style={[styles.weekRow, index > 0 && styles.divider]}>
              <View style={styles.flex}>
                <AppText variant="bodyMedium">Week of {formatShortDate(fromDateKey(week.weekStart))}</AppText>
                <AppText variant="caption" color="textMuted">
                  {formatNumber(week.averageCalories)} kcal a day · logged {week.daysLogged} of 7 days
                </AppText>
              </View>
              <AppText variant="label" color={week.weightChangeKg <= 0 ? "forest" : "warning"}>
                {signed(week.weightChangeKg, unit)}
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.card}>
        <View>
          <AppText variant="heading">Habits and consistency</AppText>
          <AppText variant="caption" color="textMuted">
            {Math.round((habitDone / (habitTotal || 1)) * 100)}% of this week's habits kept
          </AppText>
        </View>
        <HabitGrid dates={overview.week.map((d) => d.date)} habits={habits} />
      </Card>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card tone="mint" style={styles.stat}>
      <AppText variant="overline" color="forestSoft">
        {label}
      </AppText>
      <AppText variant="heading" color="forestDeep" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  goal: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  flex: { flex: 1 },
  stats: { flexDirection: "row", gap: spacing.md },
  stat: { flex: 1, padding: spacing.lg, gap: spacing.xs },
  card: { gap: spacing.lg },
  weekRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
});
