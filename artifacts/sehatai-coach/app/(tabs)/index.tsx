import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetTodaysSummaryQueryKey,
  getListMealsQueryKey,
  getGetPopularFoodsQueryKey,
  getGetMeQueryKey,
  useAnalyzeMeal,
  useGetPopularFoods,
  useGetTodaysSummary,
  useLogMeal,
  type GetPopularFoodsCity,
  type MealAnalysis,
  type MealItem,
} from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

const QUICK_PROMPTS = [
  "2 parathas and chai",
  "daal chawal with salad",
  "chicken biryani",
  "1 roti with omelette",
];

const AI_SUGGESTIONS = [
  { icon: "camera", title: "Upload meal photo", body: "Photo analysis is next in the flow." },
  { icon: "clipboard", title: "Need today's diet plan?", body: "Ask the coach for a desi plan." },
  { icon: "zap", title: "Log by text", body: "Type meals naturally, like you would say them." },
];

function getMealType() {
  const hour = new Date().getHours();
  if (hour < 11) return "breakfast" as const;
  if (hour < 16) return "lunch" as const;
  if (hour < 21) return "dinner" as const;
  return "snack" as const;
}

function caloriesRange(calories: number) {
  const low = Math.max(0, Math.round(calories * 0.85));
  const high = Math.round(calories * 1.15);
  return `${low}-${high}`;
}

function MacroPill({ label, value, color }: { label: string; value: number; color: string }) {
  const colors = useColors();
  return (
    <View style={[styles.macroPill, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
      <View style={[styles.macroDot, { backgroundColor: color }]} />
      <Text style={[styles.macroLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.macroValue, { color: colors.foreground }]}>{Math.round(value)}g</Text>
    </View>
  );
}

function InsightCard({
  icon,
  title,
  body,
  onPress,
}: {
  icon: string;
  title: string;
  body: string;
  onPress?: () => void;
}) {
  const colors = useColors();
  return (
    <TouchableOpacity
      style={[styles.insightCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.86}
    >
      <View style={[styles.insightIcon, { backgroundColor: colors.secondary }]}>
        <Feather name={icon as any} size={17} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.insightTitle, { color: colors.foreground }]}>{title}</Text>
        <Text style={[styles.insightBody, { color: colors.mutedForeground }]}>{body}</Text>
      </View>
    </TouchableOpacity>
  );
}

function AnalysisPreview({
  analysis,
  onSave,
  saving,
}: {
  analysis: MealAnalysis;
  onSave: () => void;
  saving: boolean;
}) {
  const colors = useColors();
  const firstItems = analysis.recognizedItems.slice(0, 3);

  return (
    <View style={[styles.analysisCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.analysisHeader}>
        <View>
          <Text style={[styles.cardEyebrow, { color: colors.primary }]}>AI meal estimate</Text>
          <Text style={[styles.analysisCalories, { color: colors.foreground }]}>
            {caloriesRange(analysis.totalCalories)} kcal
          </Text>
        </View>
        <View style={[styles.confidenceBadge, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.confidenceText, { color: colors.primary }]}>
            {analysis.confidence} confidence
          </Text>
        </View>
      </View>

      {firstItems.map((item, index) => (
        <View key={`${item.foodName}-${index}`} style={[styles.foodRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.foodName, { color: colors.foreground }]} numberOfLines={1}>
            {item.foodName}
          </Text>
          <Text style={[styles.foodCalories, { color: colors.mutedForeground }]}>
            {caloriesRange(item.calories)} kcal
          </Text>
        </View>
      ))}

      <View style={styles.macroRow}>
        <MacroPill label="Protein" value={analysis.totalProtein} color="#2E7D32" />
        <MacroPill label="Carbs" value={analysis.totalCarbs} color="#FF8F00" />
        <MacroPill label="Fat" value={analysis.totalFat} color="#C62828" />
      </View>

      {!!analysis.suggestions?.length && (
        <Text style={[styles.analysisSuggestion, { color: colors.mutedForeground }]}>
          {analysis.suggestions[0]}
        </Text>
      )}

      <TouchableOpacity
        style={[styles.saveMealButton, { backgroundColor: colors.primary }]}
        onPress={onSave}
        disabled={saving}
        activeOpacity={0.86}
      >
        {saving ? (
          <ActivityIndicator color={colors.primaryForeground} size="small" />
        ) : (
          <>
            <Feather name="check" size={17} color={colors.primaryForeground} />
            <Text style={[styles.saveMealText, { color: colors.primaryForeground }]}>Save meal</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}

export default function AIHomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [input, setInput] = useState("");
  const [analysis, setAnalysis] = useState<MealAnalysis | null>(null);
  const [aiNote, setAiNote] = useState("Tell me what you ate and I will estimate it with a realistic range.");
  const [refreshing, setRefreshing] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 72;
  const cityKey = (user?.city?.toLowerCase() ?? "general") as GetPopularFoodsCity;

  const { data: summary, isLoading: summaryLoading, refetch: refetchSummary } = useGetTodaysSummary({
    query: { queryKey: getGetTodaysSummaryQueryKey() },
  });
  const { data: popularFoods } = useGetPopularFoods(
    { city: cityKey },
    { query: { queryKey: getGetPopularFoodsQueryKey({ city: cityKey }) } },
  );
  const { mutateAsync: analyzeMeal, isPending: analyzing } = useAnalyzeMeal();
  const { mutateAsync: logMeal, isPending: savingMeal } = useLogMeal();

  const calTarget = user?.dailyCalorieTarget ?? 2000;
  const calConsumed = summary?.totalCalories ?? 0;
  const calRemaining = calTarget - calConsumed;
  const calPct = Math.min(calConsumed / Math.max(calTarget, 1), 1);
  const ringSize = 118;
  const ringFill = Math.max(12, Math.round(ringSize * calPct));

  const coachInsight = useMemo(() => {
    if (summaryLoading) return "I am checking today's meals.";
    if (calConsumed === 0) return "Start with one meal. A simple text description is enough.";
    if (calRemaining < 0) return `You are ${Math.round(Math.abs(calRemaining))} kcal above target. Keep dinner lighter.`;
    if ((summary?.totalProtein ?? 0) < 45) return "Protein looks low. Eggs, chicken, yogurt, or daal would help.";
    return "Today's meals look steady. Keep portions moderate and hydrate well.";
  }, [calConsumed, calRemaining, summary?.totalProtein, summaryLoading]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetchSummary();
    setRefreshing(false);
  }, [refetchSummary]);

  const handleAnalyze = useCallback(async (text?: string) => {
    const mealText = (text ?? input).trim();
    if (!mealText || analyzing) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInput("");
    setAiNote("Analyzing your meal...");

    try {
      const result = await analyzeMeal({
        data: { text: mealText, language: (user?.language as any) ?? "en" },
      });

      if (!result.recognizedItems?.length) {
        setAnalysis(null);
        setAiNote("I could not identify clear food items. Try adding portions, like '2 roti with daal'.");
        return;
      }

      setAnalysis(result);
      setAiNote(`I found ${result.recognizedItems.length} item${result.recognizedItems.length === 1 ? "" : "s"}. Review the range before saving.`);
    } catch {
      setAnalysis(null);
      setAiNote("I could not analyze that meal right now. Please try again.");
    }
  }, [analyzeMeal, analyzing, input, user?.language]);

  const handleSaveAnalysis = useCallback(async () => {
    if (!analysis?.recognizedItems?.length) return;

    try {
      const items = analysis.recognizedItems.map((item: MealItem) => ({
        foodId: item.foodId ?? undefined,
        foodName: item.foodName,
        servingG: item.servingG,
      }));

      await logMeal({
        data: {
          mealType: getMealType(),
          description: analysis.recognizedItems.map((item) => item.foodName).join(", "),
          items,
        },
      });

      setAnalysis(null);
      setAiNote("Saved. I updated today's calories and macros.");
      await qc.invalidateQueries({ queryKey: getGetTodaysSummaryQueryKey() });
      await qc.invalidateQueries({ queryKey: getListMealsQueryKey() });
      await qc.invalidateQueries({ queryKey: getGetMeQueryKey() });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert("Could not save meal", "Please review the meal and try again.");
    }
  }, [analysis, logMeal, qc]);

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: { paddingBottom: bottomPad + 22 },
    hero: { paddingTop: topPad + 14, paddingHorizontal: 20, paddingBottom: 18 },
    heroCard: {
      borderRadius: 26,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
    },
    heroGradient: { padding: 18 },
    topLine: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(255,255,255,0.2)",
    },
    avatarText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 },
    greeting: { color: "rgba(255,255,255,0.78)", fontFamily: "Inter_500Medium", fontSize: 12 },
    headline: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 24, marginTop: 3 },
    city: { color: "rgba(255,255,255,0.82)", fontFamily: "Inter_500Medium", fontSize: 12, marginTop: 2 },
    ringRow: { flexDirection: "row", alignItems: "center", marginTop: 20, gap: 16 },
    ring: {
      width: ringSize,
      height: ringSize,
      borderRadius: ringSize / 2,
      borderWidth: 9,
      borderColor: "rgba(255,255,255,0.24)",
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    ringFill: {
      position: "absolute",
      bottom: 0,
      width: "100%",
      height: ringFill,
      backgroundColor: "rgba(255,255,255,0.18)",
    },
    calorieNumber: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 27 },
    calorieLabel: { color: "rgba(255,255,255,0.78)", fontFamily: "Inter_500Medium", fontSize: 11 },
    targetBlock: { flex: 1 },
    targetLabel: { color: "rgba(255,255,255,0.78)", fontFamily: "Inter_500Medium", fontSize: 12 },
    targetValue: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 19, marginTop: 4 },
    targetSub: { color: "rgba(255,255,255,0.8)", fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 6, lineHeight: 17 },
    aiStrip: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      backgroundColor: "rgba(255,255,255,0.14)",
      borderRadius: 16,
      padding: 12,
      marginTop: 16,
    },
    aiStripText: { color: "#fff", fontFamily: "Inter_500Medium", fontSize: 13, lineHeight: 18, flex: 1 },
    sectionTitle: {
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      fontSize: 18,
      marginHorizontal: 20,
      marginTop: 8,
      marginBottom: 12,
    },
    promptCard: {
      marginHorizontal: 20,
      borderRadius: 20,
      padding: 16,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    promptHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
    promptIcon: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.secondary,
    },
    promptTitle: { color: colors.foreground, fontFamily: "Inter_700Bold", fontSize: 16 },
    promptBody: { color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19, marginBottom: 13 },
    quickRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
    quickChip: {
      borderRadius: 18,
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: colors.surfaceElevated,
      borderWidth: 1,
      borderColor: colors.border,
    },
    quickText: { color: colors.foreground, fontFamily: "Inter_500Medium", fontSize: 12 },
    contentBand: { paddingHorizontal: 20, gap: 10 },
    mealCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 13,
      borderRadius: 16,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    mealIcon: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.secondary,
      alignItems: "center",
      justifyContent: "center",
    },
    mealName: { flex: 1, color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14 },
    mealCal: { color: colors.mutedForeground, fontFamily: "Inter_500Medium", fontSize: 12 },
    emptyMeals: {
      padding: 18,
      borderRadius: 16,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      gap: 8,
    },
    emptyText: { color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13 },
    popularRow: { paddingLeft: 20, paddingRight: 8, gap: 10 },
    popularCard: {
      width: 148,
      padding: 13,
      borderRadius: 16,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    popularName: { color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 13 },
    popularMeta: { color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 5 },
    inputDock: {
      position: "absolute",
      left: 14,
      right: 14,
      bottom: Platform.OS === "web" ? 92 : insets.bottom + 66,
      borderRadius: 28,
      padding: 8,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.12,
      shadowRadius: 14,
      elevation: 8,
    },
    inputRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    iconButton: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.surfaceElevated,
      alignItems: "center",
      justifyContent: "center",
    },
    input: {
      flex: 1,
      minHeight: 42,
      maxHeight: 92,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
      fontSize: 14,
      paddingHorizontal: 6,
      paddingVertical: 8,
    },
    sendButton: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      opacity: input.trim() ? 1 : 0.55,
    },
  });

  return (
    <View style={s.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={s.hero}>
          <View style={s.heroCard}>
            <LinearGradient
              colors={["#1F7A45", "#2E7D32", "#FF8F00"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={s.heroGradient}
            >
              <View style={s.topLine}>
                <View>
                  <Text style={s.greeting}>SehatAI Coach</Text>
                  <Text style={s.headline}>Salam, {user?.name || "Friend"}</Text>
                  <Text style={s.city}>{user?.city ?? "Pakistan"} nutrition companion</Text>
                </View>
                <View style={s.avatar}>
                  <Text style={s.avatarText}>{(user?.name?.[0] ?? "S").toUpperCase()}</Text>
                </View>
              </View>

              <View style={s.ringRow}>
                <View style={s.ring}>
                  <View style={s.ringFill} />
                  <Text style={s.calorieNumber}>{Math.round(calConsumed)}</Text>
                  <Text style={s.calorieLabel}>kcal today</Text>
                </View>
                <View style={s.targetBlock}>
                  <Text style={s.targetLabel}>Daily target</Text>
                  <Text style={s.targetValue}>{Math.round(calTarget)} kcal</Text>
                  <Text style={s.targetSub}>
                    {calRemaining >= 0
                      ? `${Math.round(calRemaining)} kcal remaining`
                      : `${Math.round(Math.abs(calRemaining))} kcal above target`}
                  </Text>
                </View>
              </View>

              <View style={s.aiStrip}>
                <Feather name="activity" size={18} color="#fff" />
                <Text style={s.aiStripText}>{coachInsight}</Text>
              </View>
            </LinearGradient>
          </View>
        </View>

        <Text style={s.sectionTitle}>Ask, log, improve</Text>
        <View style={s.promptCard}>
          <View style={s.promptHeader}>
            <View style={s.promptIcon}>
              <Feather name="message-circle" size={18} color={colors.primary} />
            </View>
            <Text style={s.promptTitle}>What did you eat today?</Text>
          </View>
          <Text style={s.promptBody}>{aiNote}</Text>
          <View style={s.quickRow}>
            {QUICK_PROMPTS.map((prompt) => (
              <TouchableOpacity key={prompt} style={s.quickChip} onPress={() => handleAnalyze(prompt)} activeOpacity={0.85}>
                <Text style={s.quickText}>{prompt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {analysis && (
          <AnalysisPreview analysis={analysis} onSave={handleSaveAnalysis} saving={savingMeal} />
        )}

        <Text style={s.sectionTitle}>AI suggestions</Text>
        <View style={s.contentBand}>
          {AI_SUGGESTIONS.map((item) => (
            <InsightCard
              key={item.title}
              icon={item.icon}
              title={item.title}
              body={item.body}
              onPress={() => {
                if (item.icon === "camera") {
                  Alert.alert("Photo analysis", "Camera meal analysis is ready for the next backend endpoint.");
                } else if (item.icon === "clipboard") {
                  router.push("/(tabs)/coach");
                } else {
                  router.push("/(tabs)/log");
                }
              }}
            />
          ))}
        </View>

        <Text style={s.sectionTitle}>Today's meals</Text>
        <View style={s.contentBand}>
          {!summary?.meals?.length ? (
            <View style={s.emptyMeals}>
              <Feather name="coffee" size={28} color={colors.mutedForeground} />
              <Text style={s.emptyText}>No meals logged yet.</Text>
            </View>
          ) : (
            summary.meals.slice(0, 4).map((meal) => (
              <TouchableOpacity key={meal.id} style={s.mealCard} activeOpacity={0.85}>
                <View style={s.mealIcon}>
                  <Feather name="coffee" size={17} color={colors.primary} />
                </View>
                <Text style={s.mealName} numberOfLines={1}>{meal.description ?? meal.mealType}</Text>
                <Text style={s.mealCal}>{Math.round(meal.totalCalories)} kcal</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {!!popularFoods?.foods?.length && (
          <>
            <Text style={s.sectionTitle}>Popular nearby</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.popularRow}>
              {popularFoods.foods.slice(0, 8).map((food) => (
                <TouchableOpacity
                  key={food.id}
                  style={s.popularCard}
                  onPress={() => handleAnalyze(food.nameEn)}
                  activeOpacity={0.85}
                >
                  <Text style={s.popularName} numberOfLines={1}>{food.nameEn}</Text>
                  {!!food.nameRomanUr && <Text style={s.popularMeta} numberOfLines={1}>{food.nameRomanUr}</Text>}
                  <Text style={s.popularMeta}>{food.caloriesPer100g} kcal/100g</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}
      </ScrollView>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} pointerEvents="box-none">
        <View style={s.inputDock}>
          <View style={s.inputRow}>
            <TouchableOpacity
              style={s.iconButton}
              onPress={() => Alert.alert("Photo analysis", "Camera meal analysis is ready for the next backend endpoint.")}
              activeOpacity={0.85}
            >
              <Feather name="camera" size={19} color={colors.primary} />
            </TouchableOpacity>
            <TextInput
              style={s.input}
              value={input}
              onChangeText={setInput}
              placeholder="Tell SehatAI what you ate..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              returnKeyType="send"
              onSubmitEditing={() => handleAnalyze()}
            />
            <TouchableOpacity
              style={s.iconButton}
              onPress={() => Alert.alert("Voice logging", "Voice meal logging is planned after text and photo logging.")}
              activeOpacity={0.85}
            >
              <Feather name="mic" size={19} color={colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity
              style={s.sendButton}
              onPress={() => handleAnalyze()}
              disabled={!input.trim() || analyzing}
              activeOpacity={0.85}
            >
              {analyzing ? (
                <ActivityIndicator color={colors.primaryForeground} size="small" />
              ) : (
                <Feather name="send" size={18} color={colors.primaryForeground} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  macroRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  macroPill: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 8,
    minHeight: 58,
  },
  macroDot: { width: 7, height: 7, borderRadius: 4, marginBottom: 5 },
  macroLabel: { fontFamily: "Inter_500Medium", fontSize: 10 },
  macroValue: { fontFamily: "Inter_700Bold", fontSize: 13, marginTop: 2 },
  insightCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 17,
    padding: 14,
  },
  insightIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  insightTitle: { fontFamily: "Inter_700Bold", fontSize: 14 },
  insightBody: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 17, marginTop: 2 },
  analysisCard: {
    marginHorizontal: 20,
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
  },
  analysisHeader: { flexDirection: "row", justifyContent: "space-between", gap: 12, alignItems: "flex-start" },
  cardEyebrow: { fontFamily: "Inter_700Bold", fontSize: 11, textTransform: "uppercase" },
  analysisCalories: { fontFamily: "Inter_700Bold", fontSize: 25, marginTop: 2 },
  confidenceBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  confidenceText: { fontFamily: "Inter_600SemiBold", fontSize: 11 },
  foodRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    paddingVertical: 10,
    gap: 10,
  },
  foodName: { flex: 1, fontFamily: "Inter_600SemiBold", fontSize: 14 },
  foodCalories: { fontFamily: "Inter_500Medium", fontSize: 12 },
  analysisSuggestion: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 17, marginTop: 12 },
  saveMealButton: {
    marginTop: 14,
    borderRadius: 15,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  saveMealText: { fontFamily: "Inter_700Bold", fontSize: 14 },
});
