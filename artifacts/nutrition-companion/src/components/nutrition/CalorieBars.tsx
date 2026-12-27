import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { formatWeekday, fromDateKey } from "@/lib/date";
import type { DailyNutrition } from "@/models";
import { colors, radius, spacing } from "@/theme";

const HEIGHT = 120;

/** One bar per day against that day's target (the dashed line). */
export function CalorieBars({ days }: { days: DailyNutrition[] }) {
  const max = Math.max(...days.map((d) => Math.max(d.calories, d.target)), 1);
  const target = days[days.length - 1]?.target ?? 0;
  return (
    <View>
      <View style={styles.chart}>
        <View style={[styles.targetLine, { bottom: (target / max) * HEIGHT }]} />
        {days.map((day) => (
          <View
            key={day.date}
            style={styles.column}
            accessible
            accessibilityLabel={`${formatWeekday(fromDateKey(day.date))}: ${Math.round(day.calories)} of ${day.target} kilocalories`}
          >
            <View
              style={[
                styles.bar,
                {
                  height: Math.max(4, (day.calories / max) * HEIGHT),
                  backgroundColor: day.calories > day.target ? colors.carbs : colors.forest,
                },
              ]}
            />
          </View>
        ))}
      </View>
      <View style={styles.labels}>
        {days.map((day) => (
          <AppText key={day.date} variant="caption" color="textMuted" style={styles.label}>
            {formatWeekday(fromDateKey(day.date))}
          </AppText>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { height: HEIGHT, flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  column: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  bar: { width: "70%", borderRadius: radius.sm },
  targetLine: {
    position: "absolute",
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.textSubtle,
  },
  labels: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  label: { flex: 1, textAlign: "center" },
});
