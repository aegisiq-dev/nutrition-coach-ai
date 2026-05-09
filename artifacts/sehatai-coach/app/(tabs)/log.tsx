import React, { useState, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, ActivityIndicator, Alert, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  useAnalyzeMeal, useLogMeal,
  useListFoods, getListFoodsQueryKey,
  getGetTodaysSummaryQueryKey, getListMealsQueryKey,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";

const MEAL_TYPES = [
  { id: "breakfast", label: "Breakfast", icon: "sunrise" },
  { id: "lunch", label: "Lunch", icon: "sun" },
  { id: "dinner", label: "Dinner", icon: "moon" },
  { id: "snack", label: "Snack", icon: "coffee" },
] as const;

interface RecognizedItem {
  foodId?: string;
  foodName: string;
  servingG: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export default function LogMealScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ mealType?: string }>();
  const initialMealType =
    params.mealType && ["breakfast", "lunch", "dinner", "snack"].includes(params.mealType)
      ? params.mealType
      : "lunch";
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 60;

  const [mealType, setMealType] = useState<string>(initialMealType);
  const [text, setDescription] = useState("");
  const [items, setItems] = useState<RecognizedItem[]>([]);
  const [analyzed, setAnalyzed] = useState(false);

  const { mutateAsync: analyze, isPending: analyzing } = useAnalyzeMeal();
  const { mutateAsync: logMeal, isPending: logging } = useLogMeal();
  const { data: foods } = useListFoods({ limit: 50 }, { query: { queryKey: getListFoodsQueryKey({ limit: 50 }) } });

  const [search, setSearch] = useState("");
  const filtered = foods?.foods?.filter((f) =>
    f.nameEn.toLowerCase().includes(search.toLowerCase()) ||
    (f.nameRomanUr ?? "").toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  const handleAnalyze = async () => {
    if (!text.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const result = await analyze({ data: { text, language: "en" as const } });
      setItems((result.recognizedItems ?? []).map((item) => ({
        ...item,
        foodId: item.foodId ?? undefined,
      })));
      setAnalyzed(true);
    } catch {
      Alert.alert("Error", "Could not analyze meal. Please try again.");
    }
  };

  const handleAddFood = (food: any) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const ratio = food.typicalServingG / 100;
    setItems((prev) => [...prev, {
      foodId: food.id,
      foodName: food.nameEn,
      servingG: food.typicalServingG,
      calories: food.caloriesPer100g * ratio,
      protein: food.proteinPer100g * ratio,
      carbs: food.carbsPer100g * ratio,
      fat: food.fatPer100g * ratio,
    }]);
  };

  const handleUpdateServing = (index: number, val: string) => {
    const g = parseFloat(val) || 0;
    setItems((prev) => prev.map((item, i) => {
      if (i !== index) return item;
      const ratio = g / 100;
      const foodG = item.servingG || 1;
      const prevRatio = foodG / 100;
      const perG = {
        calories: item.calories / prevRatio,
        protein: item.protein / prevRatio,
        carbs: item.carbs / prevRatio,
        fat: item.fat / prevRatio,
      };
      return { ...item, servingG: g, calories: perG.calories * ratio, protein: perG.protein * ratio, carbs: perG.carbs * ratio, fat: perG.fat * ratio };
    }));
  };

  const handleRemove = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const totalCal = items.reduce((s, i) => s + i.calories, 0);

  const handleLog = async () => {
    if (items.length === 0) { Alert.alert("Add Items", "Please add at least one food item"); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await logMeal({
        data: {
          mealType: mealType as any,
          description: text || mealType,
          items: items.map(({ foodId, foodName, servingG }) => ({ foodId, foodName, servingG })),
        },
      });
      await qc.invalidateQueries({ queryKey: getGetTodaysSummaryQueryKey() });
      await qc.invalidateQueries({ queryKey: getListMealsQueryKey() });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setItems([]); setDescription(""); setAnalyzed(false); setSearch("");
      Alert.alert("Logged!", `${mealType} logged successfully.`);
    } catch {
      Alert.alert("Error", "Could not log meal. Please try again.");
    }
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: topPad + 16, paddingHorizontal: 20, paddingBottom: 16 },
    title: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.foreground },
    section: { marginBottom: 16, paddingHorizontal: 20 },
    sectionLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 10 },
    mealTypesRow: { flexDirection: "row", gap: 8 },
    mealTypeBtn: {
      flex: 1, borderWidth: 1.5, borderColor: colors.border,
      borderRadius: colors.radius, paddingVertical: 10, alignItems: "center",
      backgroundColor: colors.card,
    },
    mealTypeBtnSelected: { borderColor: colors.primary, backgroundColor: colors.secondary },
    mealTypeText: { fontSize: 11, fontFamily: "Inter_500Medium", color: colors.mutedForeground, marginTop: 4 },
    mealTypeTextSelected: { color: colors.primary },
    textBox: {
      borderWidth: 1.5, borderColor: colors.border, borderRadius: colors.radius,
      paddingHorizontal: 14, paddingVertical: 12, minHeight: 80,
      fontFamily: "Inter_400Regular", fontSize: 14, color: colors.foreground,
      backgroundColor: colors.card, textAlignVertical: "top",
    },
    analyzeBtn: {
      backgroundColor: colors.accent, borderRadius: colors.radius,
      paddingVertical: 12, flexDirection: "row", alignItems: "center",
      justifyContent: "center", marginTop: 8, gap: 6,
    },
    analyzeBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 14 },
    searchInput: {
      borderWidth: 1.5, borderColor: colors.border, borderRadius: colors.radius,
      paddingHorizontal: 14, paddingVertical: 12,
      fontFamily: "Inter_400Regular", fontSize: 14, color: colors.foreground,
      backgroundColor: colors.card,
    },
    foodResult: {
      flexDirection: "row", alignItems: "center", paddingVertical: 10,
      borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    foodResultName: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium", color: colors.foreground },
    foodResultCal: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginRight: 10 },
    addBtn: {
      backgroundColor: colors.primary, borderRadius: 20,
      paddingHorizontal: 12, paddingVertical: 6,
    },
    addBtnText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 12 },
    itemCard: {
      backgroundColor: colors.card, borderRadius: colors.radius,
      padding: 12, marginBottom: 8,
      borderWidth: 1, borderColor: colors.border,
    },
    itemName: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    itemMacros: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4 },
    servingRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
    servingInput: {
      borderWidth: 1, borderColor: colors.border, borderRadius: 8,
      paddingHorizontal: 10, paddingVertical: 6, width: 70,
      fontFamily: "Inter_500Medium", fontSize: 13, color: colors.foreground,
      backgroundColor: colors.background,
    },
    servingLabel: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginLeft: 6, flex: 1 },
    removeBtn: { padding: 4 },
    totalRow: {
      flexDirection: "row", justifyContent: "space-between",
      backgroundColor: colors.secondary, borderRadius: colors.radius,
      padding: 14, marginBottom: 12,
    },
    totalLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.primary },
    totalCal: { fontSize: 16, fontFamily: "Inter_700Bold", color: colors.primary },
    logBtn: {
      backgroundColor: colors.primary, borderRadius: colors.radius,
      paddingVertical: 15, alignItems: "center",
    },
    logBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 },
  });

  return (
    <View style={s.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottomPad }}>
        <View style={s.header}>
          <Text style={s.title}>Log Meal</Text>
        </View>

        {/* Meal type */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>Meal Type</Text>
          <View style={s.mealTypesRow}>
            {MEAL_TYPES.map((mt) => (
              <TouchableOpacity
                key={mt.id}
                style={[s.mealTypeBtn, mealType === mt.id && s.mealTypeBtnSelected]}
                onPress={() => { setMealType(mt.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              >
                <Feather name={mt.icon as any} size={18} color={mealType === mt.id ? colors.primary : colors.mutedForeground} />
                <Text style={[s.mealTypeText, mealType === mt.id && s.mealTypeTextSelected]}>{mt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Text description + AI analyze */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>Describe Your Meal</Text>
          <TextInput
            style={s.textBox} value={text} onChangeText={setDescription}
            placeholder="e.g. 2 roti with daal mash, salad..." placeholderTextColor={colors.mutedForeground}
            multiline numberOfLines={3}
          />
          <TouchableOpacity style={s.analyzeBtn} onPress={handleAnalyze} disabled={!text.trim() || analyzing} activeOpacity={0.85}>
            {analyzing ? <ActivityIndicator color="#fff" size="small" /> : (
              <>
                <Feather name="zap" size={16} color="#fff" />
                <Text style={s.analyzeBtnText}>AI Analyze</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Food search */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>Search Pakistani Foods</Text>
          <TextInput
            style={s.searchInput} value={search} onChangeText={setSearch}
            placeholder="biryani, daal, roti..." placeholderTextColor={colors.mutedForeground}
          />
          {search.length > 1 && filtered.slice(0, 5).map((food) => (
            <View key={food.id} style={s.foodResult}>
              <View style={{ flex: 1 }}>
                <Text style={s.foodResultName}>{food.nameEn}</Text>
                {food.nameRomanUr && <Text style={{ fontSize: 11, color: colors.mutedForeground }}>{food.nameRomanUr}</Text>}
              </View>
              <Text style={s.foodResultCal}>{food.caloriesPer100g} kcal/100g</Text>
              <TouchableOpacity style={s.addBtn} onPress={() => handleAddFood(food)}>
                <Text style={s.addBtnText}>+ Add</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Items list */}
        {items.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionLabel}>Items ({items.length})</Text>
            {items.map((item, i) => (
              <View key={i} style={s.itemCard}>
                <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
                  <Text style={[s.itemName, { flex: 1 }]}>{item.foodName}</Text>
                  <TouchableOpacity style={s.removeBtn} onPress={() => handleRemove(i)}>
                    <Feather name="x" size={16} color={colors.destructive} />
                  </TouchableOpacity>
                </View>
                <Text style={s.itemMacros}>
                  {Math.round(item.calories)} kcal • P: {Math.round(item.protein)}g • C: {Math.round(item.carbs)}g • F: {Math.round(item.fat)}g
                </Text>
                <View style={s.servingRow}>
                  <TextInput
                    style={s.servingInput}
                    value={String(Math.round(item.servingG))}
                    onChangeText={(v) => handleUpdateServing(i, v)}
                    keyboardType="decimal-pad"
                  />
                  <Text style={s.servingLabel}>grams</Text>
                </View>
              </View>
            ))}

            <View style={s.totalRow}>
              <Text style={s.totalLabel}>Total Calories</Text>
              <Text style={s.totalCal}>{Math.round(totalCal)} kcal</Text>
            </View>

            <TouchableOpacity style={s.logBtn} onPress={handleLog} disabled={logging} activeOpacity={0.85}>
              {logging ? <ActivityIndicator color="#fff" /> : <Text style={s.logBtnText}>Save Meal</Text>}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
