import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FoodPicker, MacroLine } from "@/components/nutrition";
import {
  AppText,
  Button,
  Card,
  Chip,
  Dialog,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  SampleDataBadge,
  Screen,
  StackHeader,
} from "@/components/ui";
import { useDeleteMeal, useMeal, useUpdateMeal } from "@/hooks/queries";
import { formatTime, relativeDayLabel, toDateKey } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import { itemsMacros } from "@/lib/nutrition";
import { MEAL_LABELS, MEAL_TYPES, type FoodItem, type MealType } from "@/models";
import { errorMessage } from "@/services/errors";
import { colors, radius, shadows, spacing } from "@/theme";

export default function EditMealScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isPending, isError, error, refetch } = useMeal(id);
  const updateMeal = useUpdateMeal();
  const deleteMeal = useDeleteMeal();
  const meal = data?.data ?? null;

  const [type, setType] = useState<MealType>("breakfast");
  const [items, setItems] = useState<FoodItem[]>([]);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // Copy the meal into the form once, when it first arrives.
  useEffect(() => {
    if (meal && loadedId !== meal.id) {
      setType(meal.type);
      setItems(meal.items);
      setLoadedId(meal.id);
    }
  }, [meal, loadedId]);

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/meals"));
  const totals = itemsMacros(items);

  return (
    <Screen
      header={
        <StackHeader
          title="Edit meal"
          right={
            meal ? <IconButton icon="trash-2" label="Delete meal" tone="danger" size={40} onPress={() => setConfirmingDelete(true)} /> : null
          }
        />
      }
      footerSpace={meal ? 120 + insets.bottom : undefined}
      footer={
        meal ? (
          <View style={[styles.bar, { marginBottom: insets.bottom }]}>
            <View style={styles.flex}>
              <AppText variant="heading">{formatNumber(totals.calories)} kcal</AppText>
              <AppText variant="caption" color={updateMeal.isError ? "danger" : "textMuted"} numberOfLines={1}>
                {updateMeal.isError
                  ? errorMessage(updateMeal.error)
                  : items.length
                    ? `${items.length} ${items.length === 1 ? "food" : "foods"}`
                    : "A meal needs at least one food"}
              </AppText>
            </View>
            <Button
              label="Save changes"
              icon="check"
              disabled={items.length === 0}
              loading={updateMeal.isPending}
              onPress={() => updateMeal.mutate({ id: meal.id, type, items }, { onSuccess: leave })}
            />
          </View>
        ) : undefined
      }
    >
      {isPending ? (
        <LoadingState label="Loading meal…" />
      ) : isError ? (
        <ErrorState title="Couldn't load this meal" message={errorMessage(error)} onRetry={refetch} />
      ) : !meal ? (
        <EmptyState
          icon="slash"
          title="This meal is no longer in your diary"
          actionLabel="Back to meals"
          onAction={() => router.replace("/meals")}
        />
      ) : (
        <>
          <Card tone="mint" style={styles.summary}>
            <View style={styles.summaryTop}>
              <AppText variant="label" color="forestSoft" style={styles.flex}>
                {relativeDayLabel(toDateKey(new Date(meal.loggedAt)))} · {formatTime(meal.loggedAt)}
              </AppText>
              {data?.source === "sample" ? <SampleDataBadge /> : null}
            </View>
            <MacroLine macros={totals} />
          </Card>

          <View style={styles.chips}>
            {MEAL_TYPES.map((option) => (
              <Chip key={option} label={MEAL_LABELS[option]} selected={type === option} onPress={() => setType(option)} />
            ))}
          </View>

          <FoodPicker items={items} onChange={setItems} />
        </>
      )}

      <Dialog
        visible={confirmingDelete}
        title="Delete this meal?"
        message="It will be removed from your diary."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          setConfirmingDelete(false);
          if (meal) deleteMeal.mutate(meal.id, { onSuccess: leave });
        }}
        onClose={() => setConfirmingDelete(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { gap: spacing.sm, padding: spacing.lg },
  summaryTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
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
