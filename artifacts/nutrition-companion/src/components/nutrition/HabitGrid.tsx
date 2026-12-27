import { Feather } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { formatWeekday, fromDateKey } from "@/lib/date";
import { colors, radius, spacing } from "@/theme";

export interface HabitRow {
  label: string;
  /** One entry per day, oldest first. */
  days: boolean[];
}

interface HabitGridProps {
  dates: string[];
  habits: HabitRow[];
}

/** A week of ticks per habit. */
export function HabitGrid({ dates, habits }: HabitGridProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.name} />
        {dates.map((date) => (
          <AppText key={date} variant="caption" color="textSubtle" style={styles.cellText}>
            {formatWeekday(fromDateKey(date)).slice(0, 1)}
          </AppText>
        ))}
      </View>
      {habits.map((habit) => {
        const done = habit.days.filter(Boolean).length;
        return (
          <View
            key={habit.label}
            style={styles.row}
            accessible
            accessibilityLabel={`${habit.label}: ${done} of ${habit.days.length} days`}
          >
            <View style={styles.name}>
              <AppText variant="label">{habit.label}</AppText>
              <AppText variant="caption" color="textMuted">
                {done} of {habit.days.length} days
              </AppText>
            </View>
            {habit.days.map((met, i) => (
              <View key={dates[i]} style={styles.cell}>
                <View style={[styles.dot, met ? styles.dotMet : styles.dotMissed]}>
                  {met ? <Feather name="check" size={12} color={colors.onPrimary} /> : null}
                </View>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center" },
  name: { flex: 1, minWidth: 96 },
  cell: { width: 28, alignItems: "center" },
  cellText: { width: 28, textAlign: "center" },
  dot: { width: 22, height: 22, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  dotMet: { backgroundColor: colors.forest },
  dotMissed: { backgroundColor: colors.surfaceAlt },
});
