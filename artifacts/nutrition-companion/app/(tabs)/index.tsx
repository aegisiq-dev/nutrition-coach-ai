import { useRouter } from "expo-router";
import { useMemo } from "react";

import {
  AssistantCard,
  CalorieSummaryCard,
  HydrationCard,
  InsightCard,
  TodayMeals,
} from "@/components/nutrition";
import { AppText, ErrorState, LoadingState, SampleDataBadge, Screen, SectionHeader } from "@/components/ui";
import { useDaySummary } from "@/hooks/queries";
import { formatLongDate, greetingFor, toDateKey } from "@/lib/date";
import { buildInsights, consumedMacros } from "@/lib/nutrition";
import { errorMessage } from "@/services/errors";
import { DAILY_WATER_GLASSES, useHydrationStore } from "@/store/useHydrationStore";

export default function HomeScreen() {
  const router = useRouter();
  const now = useMemo(() => new Date(), []);
  const dateKey = toDateKey(now);
  const { data, isPending, isError, error, refetch, isRefetching } = useDaySummary(dateKey);
  const glasses = useHydrationStore((s) => s.glassesByDate[dateKey] ?? 0);
  const setGlasses = useHydrationStore((s) => s.setGlasses);

  const openLogMeal = () => router.push("/log-meal");
  const summary = data?.data;
  const insights = summary ? buildInsights(summary) : [];
  const [lead, ...others] = insights;

  return (
    <Screen refreshing={isRefetching} onRefresh={refetch}>
      <AssistantCard
        greeting={greetingFor(now)}
        dateLabel={formatLongDate(now)}
        headline={lead?.title ?? "Let's look at your day"}
        detail={lead?.body}
        onLogMeal={openLogMeal}
      />

      {isPending ? (
        <LoadingState label="Reading your day…" />
      ) : isError || !summary ? (
        <ErrorState title="Couldn't load today" message={errorMessage(error)} onRetry={refetch} />
      ) : (
        <>
          {data.source === "sample" ? <SampleDataBadge /> : null}
          <CalorieSummaryCard targets={summary.targets} consumed={consumedMacros(summary.meals)} />

          {others.length ? (
            <>
              <SectionHeader title="Worth noticing" />
              {others.map((insight) => (
                <InsightCard key={insight.id} insight={insight} />
              ))}
              <AppText variant="caption" color="textSubtle">
                Worked out from your diary. Personal AI coaching isn't connected yet.
              </AppText>
            </>
          ) : null}

          <SectionHeader title="Today's meals" />
          <TodayMeals meals={summary.meals} onAdd={openLogMeal} />

          <HydrationCard
            glasses={glasses}
            goal={DAILY_WATER_GLASSES}
            onChange={(next) => setGlasses(dateKey, next)}
          />
        </>
      )}
    </Screen>
  );
}
