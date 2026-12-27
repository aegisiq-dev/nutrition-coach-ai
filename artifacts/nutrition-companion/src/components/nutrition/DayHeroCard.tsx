import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";

import { AppText, ProgressRing } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { progressRatio, remainingCalories } from "@/lib/nutrition";
import type { Macros } from "@/models";
import { colors, gradients, radius, shadows, spacing } from "@/theme";

import { MacroProgress } from "./MacroProgress";

interface DayHeroCardProps {
  consumed: Macros;
  targets: Macros;
}

/** The day at a glance: calorie ring, eaten against target, and the three macros. */
export function DayHeroCard({ consumed, targets }: DayHeroCardProps) {
  const left = remainingCalories(targets.calories, consumed.calories);
  const over = left < 0;
  return (
    <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <View style={styles.top}>
        <ProgressRing
          progress={progressRatio(consumed.calories, targets.calories)}
          size={132}
          strokeWidth={11}
          color={over ? colors.carbs : colors.mint}
          trackColor={colors.onPrimaryTrack}
        >
          <AppText variant="metric" color="onPrimary" style={styles.metric}>
            {formatNumber(Math.abs(left))}
          </AppText>
          <AppText variant="caption" color="onPrimaryMuted">
            {over ? "kcal over" : "kcal left"}
          </AppText>
        </ProgressRing>

        <View style={styles.figures}>
          <Figure label="Eaten" value={formatNumber(consumed.calories)} />
          <View style={styles.rule} />
          <Figure label="Daily target" value={formatNumber(targets.calories)} />
        </View>
      </View>

      <MacroProgress value={consumed} target={targets} tone="onPrimary" />
    </LinearGradient>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value} kilocalories`}>
      <AppText variant="caption" color="onPrimaryMuted">
        {label}
      </AppText>
      <AppText variant="title" color="onPrimary">
        {value}
        <AppText variant="label" color="onPrimaryMuted">
          {" "}
          kcal
        </AppText>
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: spacing.xl, gap: spacing.xl, ...shadows.raised },
  top: { flexDirection: "row", alignItems: "center", gap: spacing.xl },
  metric: { fontSize: 32, lineHeight: 36 },
  figures: { flex: 1, gap: spacing.md },
  rule: { height: 1, backgroundColor: colors.onPrimaryTrack },
});
