import { StyleSheet, View } from "react-native";

import { CalorieBars, WeightChart } from "@/components/nutrition";
import {
  AppText,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  SampleDataBadge,
  Screen,
} from "@/components/ui";
import { useProgressOverview } from "@/hooks/queries";
import { convertWeight, formatNumber, formatWeight } from "@/lib/format";
import { errorMessage } from "@/services/errors";
import { usePreferencesStore } from "@/store/usePreferencesStore";
import { spacing } from "@/theme";

export default function ProgressScreen() {
  const { data, isPending, isError, error, refetch, isRefetching } = useProgressOverview();
  const unit = usePreferencesStore((s) => s.weightUnit);
  const overview = data?.data;

  return (
    <Screen title="Progress" subtitle="Your weight and eating patterns." refreshing={isRefetching} onRefresh={refetch}>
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
        <>
          {data.source === "sample" ? <SampleDataBadge /> : null}
          {(() => {
            const first = overview.weights[0].weightKg;
            const latest = overview.weights[overview.weights.length - 1].weightKg;
            const change = convertWeight(latest, unit) - convertWeight(first, unit);
            const average = overview.week.reduce((sum, d) => sum + d.calories, 0) / (overview.week.length || 1);
            return (
              <>
                <View style={styles.stats}>
                  <Stat label="Current" value={formatWeight(latest, unit)} />
                  <Stat label="Change" value={`${change > 0 ? "+" : ""}${change.toFixed(1)} ${unit}`} />
                  <Stat label="Streak" value={`${overview.loggingStreakDays} days`} />
                </View>

                <Card style={styles.card}>
                  <AppText variant="heading">Weight</AppText>
                  <WeightChart entries={overview.weights} unit={unit} />
                </Card>

                <Card style={styles.card}>
                  <View>
                    <AppText variant="heading">Calories this week</AppText>
                    <AppText variant="caption" color="textMuted">
                      Daily average {formatNumber(average)} kcal · dashed line is your target
                    </AppText>
                  </View>
                  <CalorieBars days={overview.week} />
                </Card>
              </>
            );
          })()}
        </>
      )}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card tone="mint" style={styles.stat}>
      <AppText variant="overline" color="forestSoft">
        {label}
      </AppText>
      <AppText variant="heading" color="forestDeep">
        {value}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: "row", gap: spacing.md },
  stat: { flex: 1, padding: spacing.lg, gap: spacing.xs },
  card: { gap: spacing.lg },
});
