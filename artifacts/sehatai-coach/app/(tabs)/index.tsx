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
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetTodaysSummaryQueryKey,
  getListMealsQueryKey,
  getGetMeQueryKey,
  useAnalyzeMeal,
  useGetTodaysSummary,
  useLogMeal,
  type MealAnalysis,
  type MealItem,
} from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

/* -------------------------------------------------------------------------- */
/* MyNetDiary-style dashboard for SehatAI Coach (Pakistani food)              */
/* -------------------------------------------------------------------------- */

const MEAL_SECTIONS = [
  { id: "breakfast", label: "Breakfast", icon: "sunrise", hint: "Paratha, anda, chai..." },
  { id: "lunch", label: "Lunch", icon: "sun", hint: "Daal chawal, sabzi, roti..." },
  { id: "dinner", label: "Dinner", icon: "moon", hint: "Karahi, biryani, salan..." },
  { id: "snack", label: "Snacks", icon: "coffee", hint: "Samosa, fruit, chai..." },
] as const;

const QUICK_PROMPTS = [
  "2 parathas and chai",
  "daal chawal with salad",
  "chicken biryani plate",
  "1 roti with omelette",
];

function getCurrentMealType() {
  const h = new Date().getHours();
  if (h < 11) return "breakfast" as const;
  if (h < 16) return "lunch" as const;
  if (h < 21) return "dinner" as const;
  return "snack" as const;
}

function todayLabel() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

/* ------- Reusable: macro progress bar ------------------------------------ */
function MacroBar({
  label,
  value,
  target,
  color,
}: {
  label: string;
  value: number;
  target: number;
  color: string;
}) {
  const colors = useColors();
  const pct = Math.min(Math.max(value / Math.max(target, 1), 0), 1);
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
        <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: colors.foreground }}>{label}</Text>
        <Text style={{ fontFamily: "Inter_500Medium", fontSize: 11, color: colors.mutedForeground }}>
          {Math.round(value)}/{target}g
        </Text>
      </View>
      <View style={{ height: 6, backgroundColor: colors.muted, borderRadius: 3, overflow: "hidden" }}>
        <View style={{ width: `${pct * 100}%` as any, height: "100%", backgroundColor: color, borderRadius: 3 }} />
      </View>
    </View>
  );
}

/* ------- Reusable: meal section card ------------------------------------- */
function MealSectionCard({
  section,
  meals,
  onAdd,
}: {
  section: (typeof MEAL_SECTIONS)[number];
  meals: { id: string; description?: string | null; totalCalories: number }[];
  onAdd: () => void;
}) {
  const colors = useColors();
  const total = meals.reduce((s, m) => s + (m.totalCalories || 0), 0);
  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        marginBottom: 10,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View
          style={{
            width: 36, height: 36, borderRadius: 12,
            backgroundColor: colors.secondary,
            alignItems: "center", justifyContent: "center",
          }}
        >
          <Feather name={section.icon as any} size={17} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: "Inter_700Bold", fontSize: 15, color: colors.foreground }}>{section.label}</Text>
          <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: colors.mutedForeground, marginTop: 1 }}>
            {meals.length === 0 ? section.hint : `${meals.length} item${meals.length === 1 ? "" : "s"} • ${Math.round(total)} kcal`}
          </Text>
        </View>
        <TouchableOpacity
          onPress={onAdd}
          activeOpacity={0.85}
          style={{
            width: 34, height: 34, borderRadius: 17,
            backgroundColor: colors.primary,
            alignItems: "center", justifyContent: "center",
          }}
        >
          <Feather name="plus" size={18} color={colors.primaryForeground} />
        </TouchableOpacity>
      </View>

      {meals.length > 0 && (
        <View style={{ marginTop: 10, gap: 6 }}>
          {meals.slice(0, 3).map((m) => (
            <View
              key={m.id}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingVertical: 6,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              <Text
                style={{ flex: 1, fontFamily: "Inter_500Medium", fontSize: 13, color: colors.foreground }}
                numberOfLines={1}
              >
                {m.description ?? section.label}
              </Text>
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: colors.mutedForeground }}>
                {Math.round(m.totalCalories)} kcal
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

/* ------- AI analysis preview (kept lean) --------------------------------- */
function AnalysisPreview({
  analysis,
  onSave,
  onDismiss,
  saving,
}: {
  analysis: MealAnalysis;
  onSave: () => void;
  onDismiss: () => void;
  saving: boolean;
}) {
  const colors = useColors();
  return (
    <View
      style={{
        marginHorizontal: 16,
        marginTop: 4,
        marginBottom: 12,
        padding: 14,
        borderRadius: 18,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.primary,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: "Inter_700Bold", fontSize: 11, color: colors.primary, textTransform: "uppercase", letterSpacing: 0.5 }}>
            AI estimate · {analysis.confidence}
          </Text>
          <Text style={{ fontFamily: "Inter_700Bold", fontSize: 22, color: colors.foreground, marginTop: 2 }}>
            {Math.round(analysis.totalCalories)} kcal
          </Text>
        </View>
        <TouchableOpacity onPress={onDismiss} hitSlop={10}>
          <Feather name="x" size={18} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      <View style={{ marginTop: 10, gap: 4 }}>
        {analysis.recognizedItems.slice(0, 3).map((it, i) => (
          <View
            key={`${it.foodName}-${i}`}
            style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 }}
          >
            <Text style={{ flex: 1, fontFamily: "Inter_500Medium", fontSize: 13, color: colors.foreground }} numberOfLines={1}>
              {it.foodName}
            </Text>
            <Text style={{ fontFamily: "Inter_500Medium", fontSize: 12, color: colors.mutedForeground }}>
              {Math.round(it.calories)} kcal
            </Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        onPress={onSave}
        disabled={saving}
        activeOpacity={0.85}
        style={{
          marginTop: 12, borderRadius: 12, paddingVertical: 12,
          backgroundColor: colors.primary,
          flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
        }}
      >
        {saving ? (
          <ActivityIndicator size="small" color={colors.primaryForeground} />
        ) : (
          <>
            <Feather name="check" size={16} color={colors.primaryForeground} />
            <Text style={{ color: colors.primaryForeground, fontFamily: "Inter_700Bold", fontSize: 14 }}>
              Save to {getCurrentMealType()}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}

/* ========================================================================== */
export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();

  const [input, setInput] = useState("");
  const [analysis, setAnalysis] = useState<MealAnalysis | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [waterGlasses, setWaterGlasses] = useState(0);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 90;

  const { data: summary, isLoading: summaryLoading, refetch: refetchSummary } = useGetTodaysSummary({
    query: { queryKey: getGetTodaysSummaryQueryKey() },
  });
  const { mutateAsync: analyzeMeal, isPending: analyzing } = useAnalyzeMeal();
  const { mutateAsync: logMeal, isPending: savingMeal } = useLogMeal();

  /* Calorie math (MyNetDiary: Goal − Food + Exercise = Remaining) */
  const goal = user?.dailyCalorieTarget ?? 2000;
  const food = Math.round(summary?.totalCalories ?? 0);
  const exercise = 0; // placeholder until exercise endpoint
  const remaining = goal - food + exercise;
  const pct = Math.min(food / Math.max(goal, 1), 1);

  /* Macro targets — typical 30/40/30 split */
  const proteinTarget = Math.round((goal * 0.3) / 4);
  const carbsTarget = Math.round((goal * 0.4) / 4);
  const fatTarget = Math.round((goal * 0.3) / 9);

  /* Group meals by type */
  const mealsByType = useMemo(() => {
    const groups: Record<string, any[]> = { breakfast: [], lunch: [], dinner: [], snack: [] };
    (summary?.meals ?? []).forEach((m: any) => {
      (groups[m.mealType] ??= []).push(m);
    });
    return groups;
  }, [summary?.meals]);

  /* Coach line */
  const coachLine = useMemo(() => {
    if (summaryLoading) return "Loading today's plan...";
    if (food === 0) return "Tap + on a meal to log your first item.";
    if (remaining < 0) return `${Math.abs(remaining)} kcal over budget. Lighter dinner advised.`;
    if ((summary?.totalProtein ?? 0) < proteinTarget * 0.5) return "Protein is low — try eggs, chicken, or daal.";
    return `${remaining} kcal left for today. You're on track.`;
  }, [food, remaining, summary?.totalProtein, summaryLoading, proteinTarget]);

  /* Handlers */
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
    try {
      const result = await analyzeMeal({
        data: { text: mealText, language: (user?.language as any) ?? "en" },
      });
      if (!result.recognizedItems?.length) {
        Alert.alert("No items found", "Try mentioning portions, e.g. '2 roti with daal'.");
        return;
      }
      setAnalysis(result);
    } catch {
      Alert.alert("Analysis failed", "Could not analyze your meal. Please try again.");
    }
  }, [analyzeMeal, analyzing, input, user?.language]);

  const handleSaveAnalysis = useCallback(async () => {
    if (!analysis?.recognizedItems?.length) return;
    try {
      const items = analysis.recognizedItems.map((it: MealItem) => ({
        foodId: it.foodId ?? undefined,
        foodName: it.foodName,
        servingG: it.servingG,
      }));
      await logMeal({
        data: {
          mealType: getCurrentMealType(),
          description: analysis.recognizedItems.map((i) => i.foodName).join(", "),
          items,
        },
      });
      setAnalysis(null);
      await Promise.all([
        qc.invalidateQueries({ queryKey: getGetTodaysSummaryQueryKey() }),
        qc.invalidateQueries({ queryKey: getListMealsQueryKey() }),
        qc.invalidateQueries({ queryKey: getGetMeQueryKey() }),
      ]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert("Save failed", "Could not save the meal. Please try again.");
    }
  }, [analysis, logMeal, qc]);

  const goToLog = (mealId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: "/(tabs)/log", params: { mealType: mealId } });
  };

  const tapWater = (n: number) => {
    Haptics.selectionAsync();
    setWaterGlasses(n === waterGlasses ? n - 1 : n);
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContent: { paddingBottom: bottomPad + 16 },

    header: {
      paddingTop: topPad + 8,
      paddingHorizontal: 16,
      paddingBottom: 8,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    headerLeft: { flex: 1 },
    headerEyebrow: { fontFamily: "Inter_500Medium", fontSize: 12, color: colors.mutedForeground },
    headerTitle: { fontFamily: "Inter_700Bold", fontSize: 22, color: colors.foreground, marginTop: 1 },
    avatar: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: colors.primary,
      alignItems: "center", justifyContent: "center",
    },
    avatarText: { color: colors.primaryForeground, fontFamily: "Inter_700Bold", fontSize: 15 },

    /* Calorie budget card */
    budgetCard: {
      marginHorizontal: 16,
      marginTop: 8,
      backgroundColor: colors.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 18,
    },
    budgetTopRow: { flexDirection: "row", alignItems: "center", gap: 16 },
    ringWrap: {
      width: 116, height: 116, borderRadius: 58,
      borderWidth: 10, borderColor: colors.muted,
      alignItems: "center", justifyContent: "center",
      position: "relative",
    },
    ringFill: {
      position: "absolute", left: -10, top: -10,
      width: 116, height: 116, borderRadius: 58,
      borderWidth: 10, borderColor: "transparent",
      borderTopColor: colors.primary,
      borderRightColor: pct > 0.25 ? colors.primary : "transparent",
      borderBottomColor: pct > 0.5 ? colors.primary : "transparent",
      borderLeftColor: pct > 0.75 ? colors.primary : "transparent",
      transform: [{ rotate: `${pct * 360 - 90}deg` }],
    },
    ringNumber: { fontFamily: "Inter_700Bold", fontSize: 26, color: colors.foreground },
    ringLabel: { fontFamily: "Inter_500Medium", fontSize: 11, color: colors.mutedForeground, marginTop: 2 },

    budgetStats: { flex: 1, gap: 8 },
    budgetRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    budgetRowLabel: { fontFamily: "Inter_500Medium", fontSize: 12, color: colors.mutedForeground },
    budgetRowValue: { fontFamily: "Inter_700Bold", fontSize: 14, color: colors.foreground },
    budgetDivider: { height: 1, backgroundColor: colors.border, marginVertical: 2 },

    coachStrip: {
      flexDirection: "row", alignItems: "center", gap: 8,
      marginTop: 14, padding: 10, borderRadius: 12,
      backgroundColor: colors.secondary,
    },
    coachText: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 12, color: colors.secondaryForeground, lineHeight: 16 },

    /* Macros */
    macroCard: {
      marginHorizontal: 16, marginTop: 12,
      padding: 14, borderRadius: 18,
      backgroundColor: colors.card,
      borderWidth: 1, borderColor: colors.border,
      gap: 12,
    },

    /* Section title */
    sectionTitle: {
      fontFamily: "Inter_700Bold", fontSize: 16, color: colors.foreground,
      marginHorizontal: 16, marginTop: 18, marginBottom: 10,
    },

    /* Quick prompts */
    quickRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, flexWrap: "wrap" },
    quickChip: {
      borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8,
      backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    },
    quickText: { fontFamily: "Inter_500Medium", fontSize: 12, color: colors.foreground },

    /* Water */
    waterCard: {
      marginHorizontal: 16, marginBottom: 4,
      padding: 14, borderRadius: 18,
      backgroundColor: colors.card,
      borderWidth: 1, borderColor: colors.border,
    },
    waterHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
    waterTitle: { fontFamily: "Inter_700Bold", fontSize: 14, color: colors.foreground },
    waterCount: { fontFamily: "Inter_600SemiBold", fontSize: 12, color: colors.info },
    waterRow: { flexDirection: "row", gap: 6, justifyContent: "space-between" },
    waterGlass: {
      flex: 1, aspectRatio: 0.65, borderRadius: 8,
      borderWidth: 1.5, alignItems: "center", justifyContent: "flex-end",
      padding: 4,
    },

    /* Floating ask */
    inputDock: {
      position: "absolute",
      left: 12, right: 12,
      bottom: Platform.OS === "web" ? 92 : insets.bottom + 70,
      borderRadius: 28,
      paddingVertical: 6, paddingHorizontal: 6,
      backgroundColor: colors.card,
      borderWidth: 1, borderColor: colors.border,
      shadowColor: "#000", shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.12, shadowRadius: 14, elevation: 8,
      flexDirection: "row", alignItems: "center", gap: 6,
    },
    iconBtn: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: colors.surfaceElevated,
      alignItems: "center", justifyContent: "center",
    },
    input: {
      flex: 1, minHeight: 38, maxHeight: 92,
      color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 14,
      paddingHorizontal: 6, paddingVertical: 8,
    },
    sendBtn: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: colors.primary,
      alignItems: "center", justifyContent: "center",
      opacity: input.trim() ? 1 : 0.5,
    },
  });

  return (
    <View style={s.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Header */}
        <View style={s.header}>
          <View style={s.headerLeft}>
            <Text style={s.headerEyebrow}>{todayLabel()}</Text>
            <Text style={s.headerTitle}>Salam, {user?.name?.split(" ")[0] ?? "Friend"}</Text>
          </View>
          <TouchableOpacity style={s.avatar} onPress={() => router.push("/(tabs)/profile")} activeOpacity={0.85}>
            <Text style={s.avatarText}>{(user?.name?.[0] ?? "S").toUpperCase()}</Text>
          </TouchableOpacity>
        </View>

        {/* Calorie budget */}
        <View style={s.budgetCard}>
          <View style={s.budgetTopRow}>
            <View style={s.ringWrap}>
              <View style={s.ringFill} pointerEvents="none" />
              <Text style={s.ringNumber}>{remaining}</Text>
              <Text style={s.ringLabel}>kcal left</Text>
            </View>
            <View style={s.budgetStats}>
              <View style={s.budgetRow}>
                <Text style={s.budgetRowLabel}>Goal</Text>
                <Text style={s.budgetRowValue}>{goal}</Text>
              </View>
              <View style={s.budgetDivider} />
              <View style={s.budgetRow}>
                <Text style={s.budgetRowLabel}>Food</Text>
                <Text style={s.budgetRowValue}>− {food}</Text>
              </View>
              <View style={s.budgetDivider} />
              <View style={s.budgetRow}>
                <Text style={s.budgetRowLabel}>Exercise</Text>
                <Text style={s.budgetRowValue}>+ {exercise}</Text>
              </View>
            </View>
          </View>

          <View style={s.coachStrip}>
            <Feather name="message-circle" size={14} color={colors.primary} />
            <Text style={s.coachText}>{coachLine}</Text>
          </View>
        </View>

        {/* Macros */}
        <View style={s.macroCard}>
          <MacroBar label="Protein" value={summary?.totalProtein ?? 0} target={proteinTarget} color={colors.primary} />
          <MacroBar label="Carbs" value={summary?.totalCarbs ?? 0} target={carbsTarget} color={colors.accent} />
          <MacroBar label="Fat" value={summary?.totalFat ?? 0} target={fatTarget} color={colors.destructive} />
        </View>

        {/* Inline AI analysis preview */}
        {analysis && (
          <AnalysisPreview
            analysis={analysis}
            onSave={handleSaveAnalysis}
            onDismiss={() => setAnalysis(null)}
            saving={savingMeal}
          />
        )}

        {/* Meal sections */}
        <Text style={s.sectionTitle}>Today's meals</Text>
        <View style={{ paddingHorizontal: 16 }}>
          {MEAL_SECTIONS.map((sec) => (
            <MealSectionCard
              key={sec.id}
              section={sec}
              meals={mealsByType[sec.id] ?? []}
              onAdd={() => goToLog(sec.id)}
            />
          ))}
        </View>

        {/* Quick prompts */}
        <Text style={s.sectionTitle}>Quick log</Text>
        <View style={s.quickRow}>
          {QUICK_PROMPTS.map((p) => (
            <TouchableOpacity key={p} style={s.quickChip} onPress={() => handleAnalyze(p)} activeOpacity={0.85}>
              <Text style={s.quickText}>{p}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Water tracker */}
        <Text style={s.sectionTitle}>Water</Text>
        <View style={s.waterCard}>
          <View style={s.waterHeader}>
            <Text style={s.waterTitle}>Glasses today</Text>
            <Text style={s.waterCount}>{waterGlasses} / 8</Text>
          </View>
          <View style={s.waterRow}>
            {Array.from({ length: 8 }).map((_, i) => {
              const filled = i < waterGlasses;
              return (
                <TouchableOpacity
                  key={i}
                  onPress={() => tapWater(i + 1)}
                  activeOpacity={0.7}
                  style={[
                    s.waterGlass,
                    {
                      borderColor: filled ? colors.info : colors.border,
                      backgroundColor: filled ? colors.info : "transparent",
                    },
                  ]}
                >
                  <Feather name="droplet" size={14} color={filled ? "#fff" : colors.mutedForeground} />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Floating ask bar */}
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} pointerEvents="box-none">
        <View style={s.inputDock}>
          <TouchableOpacity
            style={s.iconBtn}
            onPress={() => Alert.alert("Photo analysis", "Camera meal analysis is coming soon.")}
            activeOpacity={0.85}
          >
            <Feather name="camera" size={18} color={colors.primary} />
          </TouchableOpacity>
          <TextInput
            style={s.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask AI or describe a meal..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            returnKeyType="send"
            onSubmitEditing={() => handleAnalyze()}
          />
          <TouchableOpacity
            style={s.sendBtn}
            onPress={() => handleAnalyze()}
            disabled={!input.trim() || analyzing}
            activeOpacity={0.85}
          >
            {analyzing ? (
              <ActivityIndicator color={colors.primaryForeground} size="small" />
            ) : (
              <Feather name="send" size={16} color={colors.primaryForeground} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
