import { StyleSheet, View } from "react-native";

import { AppText, Card } from "@/components/ui";
import { formatTime } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import { mealMacros } from "@/lib/nutrition";
import { MEAL_LABELS, type MealEntry } from "@/models";
import { colors, spacing } from "@/theme";

import { MealTypeIcon } from "./MealTypeIcon";

export function MealCard({ meal }: { meal: MealEntry }) {
  const totals = mealMacros(meal);
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <MealTypeIcon type={meal.type} />
        <View style={styles.flex}>
          <AppText variant="heading">{MEAL_LABELS[meal.type]}</AppText>
          <AppText variant="caption" color="textMuted">
            {formatTime(meal.loggedAt)}
          </AppText>
        </View>
        <AppText variant="heading" color="forest">
          {formatNumber(totals.calories)} kcal
        </AppText>
      </View>

      <View style={styles.items}>
        {meal.items.map((item) => (
          <View key={item.id} style={styles.item}>
            <View style={styles.flex}>
              <AppText variant="bodyMedium">{item.name}</AppText>
              <AppText variant="caption" color="textMuted">
                {item.serving}
              </AppText>
            </View>
            <AppText variant="label" color="textMuted">
              {formatNumber(item.macros.calories)} kcal
            </AppText>
          </View>
        ))}
      </View>

      <AppText variant="caption" color="textMuted">
        Protein {formatNumber(totals.proteinG)} g · Carbs {formatNumber(totals.carbsG)} g · Fat{" "}
        {formatNumber(totals.fatG)} g
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  flex: { flex: 1 },
  items: { gap: spacing.sm, paddingVertical: spacing.sm, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border },
  item: { flexDirection: "row", alignItems: "center", gap: spacing.md },
});
