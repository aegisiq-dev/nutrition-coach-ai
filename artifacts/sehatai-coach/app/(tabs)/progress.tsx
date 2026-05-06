import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetProgress, getGetProgressQueryKey,
  useLogWeight,
} from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

function StatCard({ label, value, unit, icon, color }: { label: string; value: string; unit: string; icon: string; color: string }) {
  const colors = useColors();
  return (
    <View style={{
      flex: 1, backgroundColor: colors.card, borderRadius: colors.radius,
      padding: 14, borderWidth: 1, borderColor: colors.border,
    }}>
      <Feather name={icon as any} size={18} color={color} />
      <Text style={{ fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground, marginTop: 8 }}>{value}</Text>
      <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{unit}</Text>
      <Text style={{ fontSize: 12, fontFamily: "Inter_500Medium", color: colors.mutedForeground, marginTop: 2 }}>{label}</Text>
    </View>
  );
}

function MiniCalBar({ date, calories, target }: { date: string; calories: number; target: number }) {
  const colors = useColors();
  const pct = Math.min((calories / (target || 2000)) * 100, 100);
  const d = new Date(date);
  const day = d.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 3);
  return (
    <View style={{ alignItems: "center", flex: 1 }}>
      <View style={{ width: 28, height: 80, backgroundColor: colors.muted, borderRadius: 6, justifyContent: "flex-end", overflow: "hidden" }}>
        <View style={{ height: `${pct}%` as any, backgroundColor: pct > 90 ? colors.destructive : colors.primary, borderRadius: 6 }} />
      </View>
      <Text style={{ fontSize: 10, fontFamily: "Inter_500Medium", color: colors.mutedForeground, marginTop: 6 }}>{day}</Text>
      <Text style={{ fontSize: 9, fontFamily: "Inter_400Regular", color: colors.mutedForeground }}>{Math.round(calories)}</Text>
    </View>
  );
}

export default function ProgressScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [days, setDays] = useState(7);
  const [weightInput, setWeightInput] = useState("");
  const [showWeightInput, setShowWeightInput] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 60;

  const { data: progress, isLoading, refetch } = useGetProgress(
    { days },
    { query: { queryKey: getGetProgressQueryKey({ days }) } }
  );
  const { mutateAsync: logWeight, isPending: loggingWeight } = useLogWeight();

  const handleLogWeight = async () => {
    const w = parseFloat(weightInput);
    if (!w || w < 20 || w > 300) { Alert.alert("Invalid", "Please enter a valid weight (20-300 kg)"); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await logWeight({ data: { weightKg: w } });
    await qc.invalidateQueries({ queryKey: getGetProgressQueryKey() });
    setWeightInput(""); setShowWeightInput(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const latestWeight = progress?.weightEntries?.[0]?.weightKg;
  const startWeight = progress?.weightEntries?.[progress.weightEntries.length - 1]?.weightKg;
  const weightChange = latestWeight && startWeight ? latestWeight - startWeight : null;
  const calTarget = user?.dailyCalorieTarget ?? 2000;

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: topPad + 16, paddingHorizontal: 20, paddingBottom: 16 },
    title: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.foreground },
    daysRow: { flexDirection: "row", gap: 8, paddingHorizontal: 20, marginBottom: 16 },
    dayBtn: {
      paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
      borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card,
    },
    dayBtnSelected: { borderColor: colors.primary, backgroundColor: colors.secondary },
    dayBtnText: { fontFamily: "Inter_500Medium", fontSize: 13, color: colors.mutedForeground },
    dayBtnTextSelected: { color: colors.primary },
    statsGrid: { flexDirection: "row", gap: 10, paddingHorizontal: 20, marginBottom: 16 },
    sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: colors.foreground, marginHorizontal: 20, marginBottom: 12 },
    card: {
      backgroundColor: colors.card, borderRadius: colors.radius,
      marginHorizontal: 20, marginBottom: 16, padding: 16,
      borderWidth: 1, borderColor: colors.border,
    },
    streakBanner: {
      backgroundColor: colors.primary, borderRadius: colors.radius,
      marginHorizontal: 20, marginBottom: 16, padding: 16,
      flexDirection: "row", alignItems: "center", gap: 12,
    },
    streakText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 18 },
    streakSub: { color: "rgba(255,255,255,0.8)", fontFamily: "Inter_400Regular", fontSize: 12 },
    weightRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
    weightDate: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    weightVal: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    weightInputRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8 },
    weightInput: {
      flex: 1, borderWidth: 1.5, borderColor: colors.border, borderRadius: colors.radius,
      paddingHorizontal: 14, paddingVertical: 12,
      fontFamily: "Inter_400Regular", fontSize: 15, color: colors.foreground,
      backgroundColor: colors.card,
    },
    logWeightBtn: {
      backgroundColor: colors.primary, borderRadius: colors.radius,
      paddingHorizontal: 16, paddingVertical: 12,
    },
    logWeightText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 14 },
    barsRow: { flexDirection: "row", alignItems: "flex-end", gap: 4 },
    emptyText: { color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13, textAlign: "center", paddingVertical: 16 },
  });

  return (
    <View style={s.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottomPad }}>
        <View style={s.header}>
          <Text style={s.title}>Progress</Text>
        </View>

        {/* Period selector */}
        <View style={s.daysRow}>
          {[7, 14, 30].map((d) => (
            <TouchableOpacity
              key={d}
              style={[s.dayBtn, days === d && s.dayBtnSelected]}
              onPress={() => { setDays(d); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            >
              <Text style={[s.dayBtnText, days === d && s.dayBtnTextSelected]}>{d} Days</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Streak */}
        {(progress?.streakDays ?? 0) > 0 && (
          <View style={s.streakBanner}>
            <Feather name="zap" size={28} color="#FFD700" />
            <View>
              <Text style={s.streakText}>{progress!.streakDays} day streak!</Text>
              <Text style={s.streakSub}>Keep logging to maintain your streak</Text>
            </View>
          </View>
        )}

        {/* Stats grid */}
        <View style={s.statsGrid}>
          <StatCard
            label="Avg Calories" value={String(progress?.averageCalories ?? 0)}
            unit="kcal/day" icon="zap" color={colors.accent}
          />
          <StatCard
            label="Avg Protein" value={`${progress?.averageProtein ?? 0}`}
            unit="g/day" icon="activity" color={colors.success}
          />
        </View>
        <View style={[s.statsGrid, { marginTop: -8 }]}>
          <StatCard
            label="Current Weight"
            value={latestWeight ? `${latestWeight}` : "—"}
            unit="kg" icon="user" color={colors.primary}
          />
          <StatCard
            label="Weight Change"
            value={weightChange !== null ? `${weightChange > 0 ? "+" : ""}${weightChange.toFixed(1)}` : "—"}
            unit="kg" icon={weightChange && weightChange < 0 ? "trending-down" : "trending-up"}
            color={weightChange && weightChange < 0 ? colors.success : colors.warning}
          />
        </View>

        {/* Calorie chart */}
        <Text style={s.sectionTitle}>Daily Calories</Text>
        <View style={s.card}>
          {(progress?.dailyBreakdown?.length ?? 0) === 0 ? (
            <Text style={s.emptyText}>No data for this period</Text>
          ) : (
            <View style={s.barsRow}>
              {progress!.dailyBreakdown.slice(-7).map((d) => (
                <MiniCalBar key={d.date} date={d.date} calories={d.calories} target={calTarget} />
              ))}
            </View>
          )}
        </View>

        {/* Weight log */}
        <Text style={s.sectionTitle}>Weight History</Text>
        <View style={s.card}>
          {showWeightInput ? (
            <View style={s.weightInputRow}>
              <TextInput
                style={s.weightInput} value={weightInput} onChangeText={setWeightInput}
                placeholder="Enter weight (kg)" placeholderTextColor={colors.mutedForeground}
                keyboardType="decimal-pad" autoFocus
              />
              <TouchableOpacity style={s.logWeightBtn} onPress={handleLogWeight} disabled={loggingWeight}>
                <Text style={s.logWeightText}>Save</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}
              onPress={() => { setShowWeightInput(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            >
              <Feather name="plus-circle" size={18} color={colors.primary} />
              <Text style={{ fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.primary }}>Log Today's Weight</Text>
            </TouchableOpacity>
          )}
          {(progress?.weightEntries?.length ?? 0) === 0 ? (
            <Text style={s.emptyText}>No weight entries yet</Text>
          ) : (
            progress!.weightEntries.slice(0, 5).map((entry) => (
              <View key={entry.id} style={s.weightRow}>
                <Text style={s.weightDate}>{entry.date}</Text>
                <Text style={s.weightVal}>{entry.weightKg} kg</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}
