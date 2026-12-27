import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FoodPicker } from "@/components/nutrition";
import { AppText, Button, Chip, Screen, StackHeader } from "@/components/ui";
import { useAddMeal } from "@/hooks/queries";
import { relativeDayLabel, toDateKey } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import { itemsMacros } from "@/lib/nutrition";
import { MEAL_LABELS, MEAL_TYPES, type FoodItem, type MealType } from "@/models";
import { errorMessage } from "@/services/errors";
import { colors, radius, shadows, spacing } from "@/theme";

const isMealType = (value: unknown): value is MealType => MEAL_TYPES.includes(value as MealType);
const isDateKey = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Suggests the meal slot from the time of day when none was asked for. */
function defaultMealType(now: Date): MealType {
  const hour = now.getHours();
  if (hour < 11) return "breakfast";
  if (hour < 16) return "lunch";
  if (hour < 18) return "snack";
  return "dinner";
}

export default function LogMealScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ type?: string; date?: string; focus?: string }>();
  const date = isDateKey(params.date) ? params.date : toDateKey(new Date());
  const [type, setType] = useState<MealType>(isMealType(params.type) ? params.type : defaultMealType(new Date()));
  const [items, setItems] = useState<FoodItem[]>([]);
  const addMeal = useAddMeal();

  const totals = itemsMacros(items);
  const save = () =>
    addMeal.mutate({ type, date, items }, { onSuccess: () => (router.canGoBack() ? router.back() : router.replace("/meals")) });

  return (
    <Screen
      header={<StackHeader title="Log a meal" />}
      footerSpace={120 + insets.bottom}
      footer={
        <View style={[styles.bar, { marginBottom: insets.bottom }]}>
          <View style={styles.flex}>
            <AppText variant="heading">{formatNumber(totals.calories)} kcal</AppText>
            <AppText variant="caption" color={addMeal.isError ? "danger" : "textMuted"} numberOfLines={1}>
              {addMeal.isError
                ? errorMessage(addMeal.error)
                : items.length
                  ? `${items.length} ${items.length === 1 ? "food" : "foods"} · ${relativeDayLabel(date)}`
                  : "Add at least one food"}
            </AppText>
          </View>
          <Button label="Save meal" icon="check" disabled={items.length === 0} loading={addMeal.isPending} onPress={save} />
        </View>
      }
    >
      <View style={styles.chips}>
        {MEAL_TYPES.map((option) => (
          <Chip key={option} label={MEAL_LABELS[option]} selected={type === option} onPress={() => setType(option)} />
        ))}
      </View>

      <FoodPicker items={items} onChange={setItems} autoFocusSearch={params.focus === "search"} />

      <Button label="Scan food instead" icon="camera" variant="ghost" onPress={() => router.push("/scan")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    paddingLeft: spacing.xl,
    paddingRight: spacing.md,
    ...shadows.raised,
  },
  flex: { flex: 1 },
});
