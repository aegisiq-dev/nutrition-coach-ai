import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, Card } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { consumedMacros } from "@/lib/nutrition";
import { MEAL_LABELS, MEAL_TYPES, type MealEntry } from "@/models";
import { colors, radius, spacing } from "@/theme";

import { MealTypeIcon } from "./MealTypeIcon";

interface TodayMealsProps {
  meals: MealEntry[];
  onAdd: () => void;
}

/** One compact row per meal slot, logged or still open. */
export function TodayMeals({ meals, onAdd }: TodayMealsProps) {
  return (
    <Card padded={false}>
      {MEAL_TYPES.map((type, index) => {
        const entries = meals.filter((m) => m.type === type);
        const names = entries.flatMap((m) => m.items.map((i) => i.name));
        return (
          <View key={type} style={[styles.row, index > 0 && styles.divider]}>
            <MealTypeIcon type={type} />
            <View style={styles.flex}>
              <AppText variant="bodyMedium">{MEAL_LABELS[type]}</AppText>
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                {names.length ? names.join(", ") : "Not logged yet"}
              </AppText>
            </View>
            {entries.length ? (
              <AppText variant="label" color="forest">
                {formatNumber(consumedMacros(entries).calories)} kcal
              </AppText>
            ) : (
              <Pressable
                onPress={onAdd}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Add ${MEAL_LABELS[type]}`}
                style={styles.add}
              >
                <Feather name="plus" size={18} color={colors.forest} />
              </Pressable>
            )}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  flex: { flex: 1 },
  add: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
    alignItems: "center",
    justifyContent: "center",
  },
});
