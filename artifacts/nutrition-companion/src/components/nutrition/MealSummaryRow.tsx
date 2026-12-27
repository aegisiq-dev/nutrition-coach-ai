import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { formatTime, relativeDayLabel, toDateKey } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import { mealMacros } from "@/lib/nutrition";
import { MEAL_LABELS, type MealEntry } from "@/models";
import { colors, spacing } from "@/theme";

import { FoodImage } from "./FoodImage";

export function mealTitle(meal: MealEntry): string {
  const names = meal.items.map((item) => item.name);
  return names.length > 2 ? `${names.slice(0, 2).join(", ")} +${names.length - 2}` : names.join(", ");
}

interface MealSummaryRowProps {
  meal: MealEntry;
  onPress: () => void;
  divider?: boolean;
}

/** One-line meal for lists: photo, what it was, when, calories. */
export function MealSummaryRow({ meal, onPress, divider }: MealSummaryRowProps) {
  const title = mealTitle(meal);
  const when = `${MEAL_LABELS[meal.type]} · ${relativeDayLabel(toDateKey(new Date(meal.loggedAt)))}, ${formatTime(meal.loggedAt)}`;
  const calories = formatNumber(mealMacros(meal).calories);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${when}, ${calories} kilocalories`}
      style={({ pressed }) => [styles.row, divider && styles.divider, pressed && styles.pressed]}
    >
      <FoodImage image={meal.items[0]?.image ?? "roti"} label={title} size={52} />
      <View style={styles.text}>
        <AppText variant="bodyMedium" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="caption" color="textMuted" numberOfLines={1}>
          {when}
        </AppText>
      </View>
      <AppText variant="label" color="forest">
        {calories} kcal
      </AppText>
      <Feather name="chevron-right" size={18} color={colors.textSubtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  text: { flex: 1 },
  pressed: { backgroundColor: colors.surfaceAlt },
});
