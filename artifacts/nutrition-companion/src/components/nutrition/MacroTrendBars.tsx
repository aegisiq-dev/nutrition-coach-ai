import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { formatWeekday, fromDateKey } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import { KCAL_PER_GRAM } from "@/lib/nutrition";
import type { DailyNutrition, Macros } from "@/models";
import { colors, radius, spacing } from "@/theme";

const HEIGHT = 120;

interface MacroTrendBarsProps {
  days: DailyNutrition[];
  targets: Macros;
}

/** Each day's calories split by where they came from, with weekly averages underneath. */
export function MacroTrendBars({ days, targets }: MacroTrendBarsProps) {
  const energy = days.map((day) => ({
    date: day.date,
    protein: day.proteinG * KCAL_PER_GRAM.protein,
    carbs: day.carbsG * KCAL_PER_GRAM.carbs,
    fat: day.fatG * KCAL_PER_GRAM.fat,
  }));
  const max = Math.max(...energy.map((d) => d.protein + d.carbs + d.fat), 1);
  const average = (pick: (day: DailyNutrition) => number) =>
    days.reduce((sum, day) => sum + pick(day), 0) / (days.length || 1);
  const legend = [
    { label: "Protein", color: colors.protein, average: average((d) => d.proteinG), target: targets.proteinG },
    { label: "Carbs", color: colors.carbs, average: average((d) => d.carbsG), target: targets.carbsG },
    { label: "Fat", color: colors.fat, average: average((d) => d.fatG), target: targets.fatG },
  ];

  return (
    <View style={styles.wrap}>
      <View>
        <View style={styles.chart}>
          {energy.map((day) => (
            <View key={day.date} style={styles.column}>
              <View style={styles.stack}>
                <View style={{ height: (day.fat / max) * HEIGHT, backgroundColor: colors.fat }} />
                <View style={{ height: (day.carbs / max) * HEIGHT, backgroundColor: colors.carbs }} />
                <View style={{ height: (day.protein / max) * HEIGHT, backgroundColor: colors.protein }} />
              </View>
            </View>
          ))}
        </View>
        <View style={styles.labels}>
          {energy.map((day) => (
            <AppText key={day.date} variant="caption" color="textMuted" style={styles.label}>
              {formatWeekday(fromDateKey(day.date))}
            </AppText>
          ))}
        </View>
      </View>

      <View style={styles.legend}>
        {legend.map((entry) => (
          <View
            key={entry.label}
            style={styles.legendItem}
            accessible
            accessibilityLabel={`${entry.label}: daily average ${formatNumber(entry.average)} grams, target ${formatNumber(entry.target)} grams`}
          >
            <View style={styles.legendTitle}>
              <View style={[styles.dot, { backgroundColor: entry.color }]} />
              <AppText variant="caption" color="textMuted">
                {entry.label}
              </AppText>
            </View>
            <AppText variant="bodyMedium">{formatNumber(entry.average)} g</AppText>
            <AppText variant="caption" color="textSubtle">
              target {formatNumber(entry.target)} g
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  chart: { height: HEIGHT, flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  column: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  stack: { width: "70%", borderRadius: radius.sm, overflow: "hidden" },
  labels: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  label: { flex: 1, textAlign: "center" },
  legend: { flexDirection: "row", gap: spacing.md },
  legendItem: { flex: 1 },
  legendTitle: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
