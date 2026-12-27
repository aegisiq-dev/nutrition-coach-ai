import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { MacroProgress, MealCard, MealTypeIcon, mealTitle } from "@/components/nutrition";
import {
  AppText,
  Button,
  Card,
  Dialog,
  ErrorState,
  IconButton,
  LoadingState,
  SampleDataBadge,
  Screen,
} from "@/components/ui";
import { useDaySummary, useDeleteMeal } from "@/hooks/queries";
import { addDays, fromDateKey, relativeDayLabel, toDateKey } from "@/lib/date";
import { formatNumber } from "@/lib/format";
import { consumedMacros } from "@/lib/nutrition";
import { MEAL_LABELS, MEAL_TYPES, type MealEntry, type MealType } from "@/models";
import { errorMessage } from "@/services/errors";
import { colors, radius, spacing } from "@/theme";

export default function MealsScreen() {
  const router = useRouter();
  const todayKey = toDateKey(new Date());
  const [dateKey, setDateKey] = useState(todayKey);
  const [pendingDelete, setPendingDelete] = useState<MealEntry | null>(null);
  const day = useDaySummary(dateKey);
  const deleteMeal = useDeleteMeal();
  const summary = day.summary;

  const shiftDay = (days: number) => setDateKey(toDateKey(addDays(fromDateKey(dateKey), days)));
  const openLog = (type?: MealType) =>
    router.push({ pathname: "/log-meal", params: type ? { type, date: dateKey } : { date: dateKey } });

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteMeal.mutate(pendingDelete.id);
    setPendingDelete(null);
  };

  return (
    <Screen
      title="Meals"
      refreshing={day.isRefetching}
      onRefresh={day.refetch}
      footerSpace={104}
      footer={
        <View style={styles.fab}>
          <Button label="Add meal" icon="plus" onPress={() => openLog()} />
        </View>
      }
    >
      <View style={styles.dateRow}>
        <IconButton icon="chevron-left" label="Previous day" tone="surface" size={40} onPress={() => shiftDay(-1)} />
        <View style={styles.dateLabel}>
          <AppText variant="heading" accessibilityLiveRegion="polite">
            {relativeDayLabel(dateKey)}
          </AppText>
        </View>
        <IconButton
          icon="chevron-right"
          label="Next day"
          tone="surface"
          size={40}
          disabled={dateKey === todayKey}
          onPress={() => shiftDay(1)}
        />
      </View>

      <Pressable
        onPress={() => router.push({ pathname: "/log-meal", params: { date: dateKey, focus: "search" } })}
        accessibilityRole="search"
        accessibilityLabel="Search food to add"
        style={({ pressed }) => [styles.search, pressed && styles.pressed]}
      >
        <Feather name="search" size={18} color={colors.textMuted} />
        <AppText color="textSubtle">Search food to add</AppText>
      </Pressable>

      {day.isPending ? (
        <LoadingState label="Loading your meals…" />
      ) : day.isError || !summary ? (
        <ErrorState title="Couldn't load your meals" message={errorMessage(day.error)} onRetry={day.refetch} />
      ) : (
        <>
          {day.source === "sample" ? <SampleDataBadge /> : null}

          <Card style={styles.summary}>
            <AppText variant="label" color="textMuted">
              <AppText variant="title">{formatNumber(consumedMacros(summary.meals).calories)}</AppText> of{" "}
              {formatNumber(summary.targets.calories)} kcal
            </AppText>
            <MacroProgress value={consumedMacros(summary.meals)} target={summary.targets} />
          </Card>

          <View>
            {MEAL_TYPES.map((type, index) => {
              const entries = summary.meals.filter((meal) => meal.type === type);
              const last = index === MEAL_TYPES.length - 1;
              return (
                <View key={type} style={styles.slot}>
                  <View style={styles.rail}>
                    <MealTypeIcon type={type} />
                    {last ? null : <View style={styles.line} />}
                  </View>
                  <View style={[styles.slotBody, !last && styles.slotGap]}>
                    <View style={styles.slotHeader}>
                      <AppText variant="heading" accessibilityRole="header" style={styles.flex}>
                        {MEAL_LABELS[type]}
                      </AppText>
                      {entries.length ? (
                        <AppText variant="label" color="textMuted">
                          {formatNumber(consumedMacros(entries).calories)} kcal
                        </AppText>
                      ) : null}
                    </View>
                    {entries.map((meal) => (
                      <MealCard
                        key={meal.id}
                        meal={meal}
                        onEdit={() => router.push({ pathname: "/meal/[id]", params: { id: meal.id } })}
                        onDelete={() => setPendingDelete(meal)}
                      />
                    ))}
                    {entries.length === 0 ? (
                      <Pressable
                        onPress={() => openLog(type)}
                        accessibilityRole="button"
                        accessibilityLabel={`Add ${MEAL_LABELS[type]}`}
                        style={({ pressed }) => [styles.empty, pressed && styles.pressed]}
                      >
                        <Feather name="plus" size={16} color={colors.forest} />
                        <AppText variant="label" color="forest">
                          Add {MEAL_LABELS[type].toLowerCase()}
                        </AppText>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}

      <Dialog
        visible={pendingDelete !== null}
        title="Delete this meal?"
        message={pendingDelete ? `${mealTitle(pendingDelete)} will be removed from ${relativeDayLabel(dateKey).toLowerCase()}'s diary.` : undefined}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onClose={() => setPendingDelete(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  dateRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  dateLabel: { flex: 1, alignItems: "center" },
  search: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  summary: { gap: spacing.md },
  slot: { flexDirection: "row", gap: spacing.md },
  rail: { alignItems: "center" },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: spacing.xs },
  slotBody: { flex: 1, gap: spacing.md },
  slotGap: { paddingBottom: spacing.xl },
  slotHeader: { flexDirection: "row", alignItems: "center", minHeight: 40 },
  flex: { flex: 1 },
  empty: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.mintAccent,
  },
  fab: { alignSelf: "flex-end" },
});
