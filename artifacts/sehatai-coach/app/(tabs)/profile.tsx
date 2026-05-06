import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Switch, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

function ProfileRow({ icon, label, value, onPress }: { icon: string; label: string; value?: string; onPress?: () => void }) {
  const colors = useColors();
  return (
    <TouchableOpacity
      style={{ flexDirection: "row", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border }}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.secondary, alignItems: "center", justifyContent: "center", marginRight: 12 }}>
        <Feather name={icon as any} size={16} color={colors.primary} />
      </View>
      <Text style={{ flex: 1, fontSize: 14, fontFamily: "Inter_500Medium", color: colors.foreground }}>{label}</Text>
      {value && <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginRight: 8 }}>{value}</Text>}
      {onPress && <Feather name="chevron-right" size={16} color={colors.mutedForeground} />}
    </TouchableOpacity>
  );
}

const GOAL_LABELS: Record<string, string> = {
  weight_loss: "Weight Loss",
  muscle_gain: "Muscle Gain",
  diabetes_friendly: "Diabetes-Friendly",
  general_health: "General Health",
};
const ACTIVITY_LABELS: Record<string, string> = {
  sedentary: "Sedentary",
  light: "Light",
  moderate: "Moderate",
  active: "Active",
  very_active: "Very Active",
};
const LANG_LABELS: Record<string, string> = {
  en: "English",
  ur: "اردو",
  roman_ur: "Roman Urdu",
};

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 + 84 : insets.bottom + 60;

  const { data: profile } = useGetMe({
    query: { queryKey: getGetMeQueryKey() },
  });

  const u = profile ?? user;

  const handleLogout = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            await logout();
            router.replace("/(auth)/login");
          },
        },
      ]
    );
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: topPad + 16, paddingHorizontal: 20, paddingBottom: 20 },
    title: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.foreground },
    avatarBox: { alignItems: "center", paddingVertical: 24 },
    avatar: {
      width: 84, height: 84, borderRadius: 42,
      backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginBottom: 12,
    },
    avatarLetter: { fontSize: 36, color: "#fff", fontFamily: "Inter_700Bold" },
    avatarName: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground },
    avatarEmail: { fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4 },
    goalBadge: {
      backgroundColor: colors.secondary, borderRadius: 20,
      paddingHorizontal: 14, paddingVertical: 6, marginTop: 10,
    },
    goalText: { color: colors.primary, fontFamily: "Inter_600SemiBold", fontSize: 13 },
    card: {
      backgroundColor: colors.card, borderRadius: colors.radius,
      marginHorizontal: 20, marginBottom: 16, paddingHorizontal: 16,
      borderWidth: 1, borderColor: colors.border,
    },
    sectionLabel: {
      fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.mutedForeground,
      marginHorizontal: 20, marginBottom: 8, marginTop: 4, textTransform: "uppercase", letterSpacing: 0.5,
    },
    logoutBtn: {
      marginHorizontal: 20, marginTop: 8, borderWidth: 1.5, borderColor: colors.destructive,
      borderRadius: colors.radius, paddingVertical: 14, alignItems: "center",
    },
    logoutText: { color: colors.destructive, fontFamily: "Inter_600SemiBold", fontSize: 15 },
    calorieBanner: {
      backgroundColor: colors.primary, borderRadius: colors.radius,
      marginHorizontal: 20, marginBottom: 16, padding: 16,
      flexDirection: "row", alignItems: "center", gap: 12,
    },
    calBannerText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 22 },
    calBannerSub: { color: "rgba(255,255,255,0.8)", fontFamily: "Inter_400Regular", fontSize: 12 },
  });

  return (
    <View style={s.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottomPad }}>
        <View style={s.header}>
          <Text style={s.title}>Profile</Text>
        </View>

        <View style={s.avatarBox}>
          <View style={s.avatar}>
            <Text style={s.avatarLetter}>{(u?.name ?? "U")[0].toUpperCase()}</Text>
          </View>
          <Text style={s.avatarName}>{u?.name ?? "User"}</Text>
          <Text style={s.avatarEmail}>{u?.email ?? ""}</Text>
          {u?.goal && (
            <View style={s.goalBadge}>
              <Text style={s.goalText}>{GOAL_LABELS[u.goal] ?? u.goal}</Text>
            </View>
          )}
        </View>

        {u?.dailyCalorieTarget && (
          <View style={s.calorieBanner}>
            <Feather name="zap" size={28} color="#FFD700" />
            <View>
              <Text style={s.calBannerText}>{u.dailyCalorieTarget} kcal</Text>
              <Text style={s.calBannerSub}>Your daily calorie target</Text>
            </View>
          </View>
        )}

        <Text style={s.sectionLabel}>Personal Info</Text>
        <View style={s.card}>
          <ProfileRow icon="map-pin" label="City" value={u?.city ?? "Not set"} />
          <ProfileRow icon="globe" label="Language" value={LANG_LABELS[u?.language ?? "en"]} />
          <ProfileRow icon="activity" label="Activity Level" value={ACTIVITY_LABELS[u?.activityLevel ?? ""] ?? "Not set"} />
          <ProfileRow icon="user" label="Age" value={u?.age ? `${u.age} years` : "Not set"} />
          {u?.heightCm && <ProfileRow icon="bar-chart" label="Height" value={`${u.heightCm} cm`} />}
          {u?.weightKg && <ProfileRow icon="award" label="Weight" value={`${u.weightKg} kg`} />}
          {u?.targetWeightKg && <ProfileRow icon="target" label="Target Weight" value={`${u.targetWeightKg} kg`} />}
        </View>

        {(u?.healthFlags ?? []).length > 0 && (
          <>
            <Text style={s.sectionLabel}>Health Conditions</Text>
            <View style={s.card}>
              {(u?.healthFlags ?? []).map((flag) => (
                <ProfileRow key={flag} icon="heart" label={flag} />
              ))}
            </View>
          </>
        )}

        <Text style={s.sectionLabel}>Account</Text>
        <View style={s.card}>
          <ProfileRow
            icon="edit-2"
            label="Edit Profile"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/onboarding");
            }}
          />
        </View>

        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.85}>
          <Text style={s.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
