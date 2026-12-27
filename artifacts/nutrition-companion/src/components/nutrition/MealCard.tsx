import { StyleSheet, View } from "react-native";

import { AppText, Card, IconButton } from "@/components/ui";
import { formatTime } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import { itemMacros, mealMacros } from "@/lib/nutrition";
import type { MealEntry } from "@/models";
import { colors, spacing } from "@/theme";

import { FoodImage } from "./FoodImage";
import { MacroLine } from "./MacroLine";
import { mealTitle } from "./MealSummaryRow";

interface MealCardProps {
  meal: MealEntry;
  onEdit: () => void;
  onDelete: () => void;
}

/** A logged meal in full: photo, foods and portions, calories, macros, edit and delete. */
export function MealCard({ meal, onEdit, onDelete }: MealCardProps) {
  const totals = mealMacros(meal);
  const title = mealTitle(meal);
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <FoodImage image={meal.items.find((item) => item.image)?.image ?? null} label={title} size={72} />
        <View style={styles.flex}>
          <AppText variant="heading" numberOfLines={2}>
            {title}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {formatTime(meal.loggedAt)}
          </AppText>
          <AppText variant="bodyMedium" color="forest" style={styles.calories}>
            {formatNumber(totals.calories)} kcal
          </AppText>
        </View>
      </View>

      <View style={styles.items}>
        {meal.items.map((item) => (
          <View key={item.key} style={styles.item}>
            <AppText variant="label" style={styles.flex} numberOfLines={1}>
              {item.quantity} × {item.name}
              <AppText variant="caption" color="textMuted">
                {"  "}
                {item.serving.label}
              </AppText>
            </AppText>
            <AppText variant="caption" color="textMuted">
              {formatNumber(itemMacros(item).calories)} kcal
            </AppText>
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <View style={styles.flex}>
          <MacroLine macros={totals} />
        </View>
        <IconButton icon="edit-2" label={`Edit ${title}`} tone="mint" size={40} onPress={onEdit} />
        <IconButton icon="trash-2" label={`Delete ${title}`} tone="danger" size={40} onPress={onDelete} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.lg },
  header: { flexDirection: "row", gap: spacing.md, alignItems: "center" },
  flex: { flex: 1 },
  calories: { marginTop: spacing.xs },
  items: { gap: spacing.xs, paddingVertical: spacing.md, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border },
  item: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  footer: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
});
