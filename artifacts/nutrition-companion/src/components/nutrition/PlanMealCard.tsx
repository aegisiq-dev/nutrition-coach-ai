import { StyleSheet, View } from "react-native";

import { AppText, Button, Card } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { MEAL_LABELS, type PlannedMeal } from "@/models";
import { colors, fonts, spacing } from "@/theme";

import { FoodImage } from "./FoodImage";
import { MacroLine } from "./MacroLine";

interface PlanMealCardProps {
  meal: PlannedMeal;
  onSwap: () => void;
}

/** A recommended meal: what, how much, why, and a way to swap it. */
export function PlanMealCard({ meal, onSwap }: PlanMealCardProps) {
  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        <FoodImage image={meal.image} label={meal.title} size={84} />
        <View style={styles.flex}>
          <AppText variant="overline" color="textSubtle">
            {MEAL_LABELS[meal.type]} · {formatNumber(meal.macros.calories)} kcal
          </AppText>
          <AppText variant="heading">{meal.title}</AppText>
          <AppText variant="label" color="textMuted" style={styles.regular}>
            {meal.portion}
          </AppText>
        </View>
      </View>
      <AppText variant="label" color="forestSoft" style={styles.regular}>
        {meal.reason}
      </AppText>
      <View style={styles.footer}>
        <View style={styles.flex}>
          <MacroLine macros={meal.macros} />
        </View>
        <Button
          label="Swap"
          icon="repeat"
          variant="secondary"
          size="sm"
          onPress={onSwap}
          accessibilityLabel={`Swap ${meal.title}`}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.lg },
  top: { flexDirection: "row", gap: spacing.md, alignItems: "center" },
  flex: { flex: 1 },
  regular: { fontFamily: fonts.body },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
