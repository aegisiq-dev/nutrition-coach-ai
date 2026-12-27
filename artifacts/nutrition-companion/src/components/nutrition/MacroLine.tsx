import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import type { Macros } from "@/models";
import { colors, spacing } from "@/theme";

/** Compact "P 21 g · C 49 g · F 29 g" row with colour dots. */
export function MacroLine({ macros }: { macros: Macros }) {
  const parts = [
    { key: "Protein", value: macros.proteinG, color: colors.protein },
    { key: "Carbs", value: macros.carbsG, color: colors.carbs },
    { key: "Fat", value: macros.fatG, color: colors.fat },
  ];
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={parts.map((p) => `${p.key} ${formatNumber(p.value)} grams`).join(", ")}
    >
      {parts.map((part) => (
        <View key={part.key} style={styles.part}>
          <View style={[styles.dot, { backgroundColor: part.color }]} />
          <AppText variant="caption" color="textMuted">
            {part.key} {formatNumber(part.value)} g
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", columnGap: spacing.md, rowGap: spacing.xs },
  part: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
