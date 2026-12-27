import { StyleSheet, View } from "react-native";

import { AppText, ProgressBar } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { progressRatio } from "@/lib/nutrition";
import type { Macros } from "@/models";
import { colors, spacing } from "@/theme";

interface MacroProgressProps {
  value: Macros;
  target: Macros;
  /** "onPrimary" for use on the brand gradient. */
  tone?: "default" | "onPrimary";
}

/** Protein, carbs and fat against their targets, as three labelled bars side by side. */
export function MacroProgress({ value, target, tone = "default" }: MacroProgressProps) {
  const onPrimary = tone === "onPrimary";
  const rows = [
    { label: "Protein", value: value.proteinG, target: target.proteinG, color: onPrimary ? colors.mint : colors.protein },
    { label: "Carbs", value: value.carbsG, target: target.carbsG, color: colors.carbs },
    { label: "Fat", value: value.fatG, target: target.fatG, color: colors.fat },
  ];
  return (
    <View style={styles.row}>
      {rows.map((row) => (
        <View
          key={row.label}
          style={styles.cell}
          accessible
          accessibilityLabel={`${row.label}: ${formatNumber(row.value)} of ${formatNumber(row.target)} grams`}
        >
          <AppText variant="caption" color={onPrimary ? "onPrimaryMuted" : "textMuted"}>
            {row.label}
          </AppText>
          <AppText variant="label" color={onPrimary ? "onPrimary" : "text"}>
            {formatNumber(row.value)}
            <AppText variant="caption" color={onPrimary ? "onPrimaryMuted" : "textMuted"}>
              {" "}
              / {formatNumber(row.target)} g
            </AppText>
          </AppText>
          <ProgressBar
            progress={progressRatio(row.value, row.target)}
            color={row.color}
            trackColor={onPrimary ? colors.onPrimaryTrack : colors.surfaceAlt}
            height={6}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.lg },
  cell: { flex: 1, gap: spacing.xs },
});
