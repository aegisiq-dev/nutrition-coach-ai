import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import {
  ConversationBar,
  DayHeroCard,
  HydrationCard,
  InsightCard,
  MealSummaryRow,
  QuickActions,
  type QuickAction,
} from "@/components/nutrition";
import {
  AppText,
  Avatar,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  FadeIn,
  LoadingState,
  SampleDataBadge,
  Screen,
  SectionHeader,
} from "@/components/ui";
import { useProfile } from "@/hooks/account";
import { useDaySummary, useRecentMeals, useWater } from "@/hooks/queries";
import { formatLongDate, greetingFor, toDateKey } from "@/lib/date";
import { buildInsights, consumedMacros } from "@/lib/nutrition";
import { errorMessage } from "@/services/errors";
import { DAILY_WATER_GLASSES } from "@/services/progressService";
import { spacing } from "@/theme";

export default function HomeScreen() {
  const router = useRouter();
  const now = useMemo(() => new Date(), []);
  const dateKey = toDateKey(now);
  const name = useProfile().profile.name;
  const day = useDaySummary(dateKey);
  const recent = useRecentMeals(3);
  const water = useWater(dateKey);

  const firstName = name.trim().split(/\s+/)[0] || "there";
  const insights = day.summary ? buildInsights(day.summary) : [];

  const actions: QuickAction[] = [
    { key: "log", icon: "plus-circle", title: "Log a meal", detail: "Search and add foods", onPress: () => router.push("/log-meal") },
    { key: "scan", icon: "camera", title: "Scan food", detail: "Use your camera", onPress: () => router.push("/scan") },
    { key: "coach", icon: "message-circle", title: "Ask AI coach", detail: "Questions about your day", onPress: () => router.push("/coach") },
    { key: "plan", icon: "calendar", title: "View diet plan", detail: "Today and the week", onPress: () => router.navigate("/plan") },
  ];

  const refresh = () => {
    day.refetch();
    recent.refetch();
  };

  return (
    <Screen
      refreshing={day.isRefetching}
      onRefresh={refresh}
      footer={
        <ConversationBar
          onSubmit={(question) => router.push({ pathname: "/coach", params: { q: question } })}
          onCamera={() => router.push("/scan")}
        />
      }
    >
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText color="textMuted">{greetingFor(now)},</AppText>
          <AppText variant="display" accessibilityRole="header" numberOfLines={1}>
            {firstName}
          </AppText>
        </View>
        <Pressable
          onPress={() => router.navigate("/profile")}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
        >
          <Avatar name={name} size={48} />
        </Pressable>
      </View>

      <View style={styles.meta}>
        <AppText variant="label" color="textMuted" style={styles.flex}>
          {formatLongDate(now)}
        </AppText>
        {day.source === "sample" ? <SampleDataBadge /> : null}
      </View>

      {day.isPending ? (
        <LoadingState label="Reading your day…" />
      ) : day.isError || !day.summary ? (
        <ErrorState title="Couldn't load today" message={errorMessage(day.error)} onRetry={refresh} />
      ) : (
        <FadeIn style={styles.stack}>
          <DayHeroCard consumed={consumedMacros(day.summary.meals)} targets={day.summary.targets} />

          <QuickActions actions={actions} />

          <SectionHeader title="Recent meals" actionLabel="See all" onAction={() => router.navigate("/meals")} />
          {recent.isPending ? (
            <LoadingState label="Loading meals…" />
          ) : recent.isError ? (
            <ErrorState title="Couldn't load meals" message={errorMessage(recent.error)} onRetry={recent.refetch} />
          ) : recent.data.data.length === 0 ? (
            <Card>
              <EmptyState
                icon="book-open"
                title="No meals yet"
                message="Meals you log will show up here."
                actionLabel="Log a meal"
                onAction={() => router.push("/log-meal")}
              />
            </Card>
          ) : (
            <Card padded={false}>
              {recent.data.data.map((meal, index) => (
                <MealSummaryRow
                  key={meal.id}
                  meal={meal}
                  divider={index > 0}
                  onPress={() => router.push({ pathname: "/meal/[id]", params: { id: meal.id } })}
                />
              ))}
            </Card>
          )}

          <SectionHeader title="Insights" right={<Badge label="Preview · not AI yet" tone="muted" />} />
          {insights.map((insight) => (
            <InsightCard key={insight.id} insight={insight} />
          ))}

          <HydrationCard glasses={water.glasses} goal={DAILY_WATER_GLASSES} onChange={water.setGlasses} />
          {water.error ? (
            <AppText variant="caption" color="danger">
              {errorMessage(water.error)}
            </AppText>
          ) : null}
        </FadeIn>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  flex: { flex: 1 },
  meta: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: -spacing.sm },
  stack: { gap: spacing.lg },
});
