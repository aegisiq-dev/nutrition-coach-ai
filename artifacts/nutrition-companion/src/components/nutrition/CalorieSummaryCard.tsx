import { StyleSheet, View } from "react-native";

import { AppText, Card, ProgressBar, ProgressRing } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { progressRatio, remainingCalories } from "@/lib/nutrition";
import type { Macros } from "@/models";
import { colors, spacing } from "@/theme";

interface CalorieSummaryCardProps {
  targets: Macros;
  consumed: Macros;
}

export function CalorieSummaryCard({ targets, consumed }: CalorieSummaryCardProps) {
  const left = remainingCalories(targets.calories, consumed.calories);
  const over = left < 0;
  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        <ProgressRing
          progress={progressRatio(consumed.calories, targets.calories)}
          color={over ? colors.fat : colors.forest}
        >
          <AppText variant="metric" color={over ? "danger" : "forest"}>
            {formatNumber(Math.abs(left))}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {over ? "kcal over" : "kcal left"}
          </AppText>
        </ProgressRing>
        <View style={styles.figures}>
          <Figure label="Eaten" value={`${formatNumber(consumed.calories)} kcal`} />
          <Figure label="Target" value={`${formatNumber(targets.calories)} kcal`} />
        </View>
      </View>

      <View style={styles.macros}>
        <MacroRow label="Protein" value={consumed.proteinG} target={targets.proteinG} color={colors.protein} />
        <MacroRow label="Carbs" value={consumed.carbsG} target={targets.carbsG} color={colors.carbs} />
        <MacroRow label="Fat" value={consumed.fatG} target={targets.fatG} color={colors.fat} />
      </View>
    </Card>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <AppText variant="overline" color="textSubtle">
        {label}
      </AppText>
      <AppText variant="heading">{value}</AppText>
    </View>
  );
}

function MacroRow({ label, value, target, color }: { label: string; value: number; target: number; color: string }) {
  return (
    <View style={styles.macroRow}>
      <View style={styles.macroLabels}>
        <AppText variant="label">{label}</AppText>
        <AppText variant="caption" color="textMuted">
          {formatNumber(value)} / {formatNumber(target)} g
        </AppText>
      </View>
      <ProgressBar progress={progressRatio(value, target)} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.xl },
  top: { flexDirection: "row", alignItems: "center", gap: spacing.xl },
  figures: { flex: 1, gap: spacing.lg },
  macros: { gap: spacing.md },
  macroRow: { gap: spacing.xs + 2 },
  macroLabels: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
});
