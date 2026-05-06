import React, { useState } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  TextInput, ActivityIndicator, Platform, Alert,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

const CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Peshawar", "Multan", "Quetta", "Other"];
const GOALS = [
  { id: "weight_loss", label: "Weight Loss", icon: "trending-down", desc: "Lose weight healthily" },
  { id: "muscle_gain", label: "Muscle Gain", icon: "activity", desc: "Build strength & muscle" },
  { id: "diabetes_friendly", label: "Diabetes-Friendly", icon: "heart", desc: "Manage blood sugar" },
  { id: "general_health", label: "General Health", icon: "sun", desc: "Eat better overall" },
];
const ACTIVITY_LEVELS = [
  { id: "sedentary", label: "Sedentary", desc: "Office work, minimal walking" },
  { id: "light", label: "Light", desc: "1-3 days light exercise/week" },
  { id: "moderate", label: "Moderate", desc: "3-5 days exercise/week" },
  { id: "active", label: "Active", desc: "6-7 days hard exercise" },
  { id: "very_active", label: "Very Active", desc: "Physical labor / athlete" },
];
const LANGUAGES = [
  { id: "en", label: "English" },
  { id: "roman_ur", label: "Roman Urdu" },
  { id: "ur", label: "اردو" },
];
const HEALTH_FLAGS = ["Diabetes", "Hypertension", "Heart Disease", "Thyroid", "PCOS", "Cholesterol"];

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { completeOnboarding, user } = useAuth();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

  const [city, setCity] = useState("");
  const [language, setLanguage] = useState("en");
  const [goal, setGoal] = useState("");
  const [activityLevel, setActivityLevel] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [targetWeightKg, setTargetWeightKg] = useState("");
  const [healthFlags, setHealthFlags] = useState<string[]>([]);

  const TOTAL_STEPS = 5;
  const progress = ((step + 1) / TOTAL_STEPS) * 100;

  const canProceed = () => {
    if (step === 0) return !!city && !!language;
    if (step === 1) return !!goal;
    if (step === 2) return !!activityLevel;
    if (step === 3) return !!gender;
    return true;
  };

  const handleNext = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step < TOTAL_STEPS - 1) {
      setStep(step + 1);
    } else {
      setLoading(true);
      try {
        await completeOnboarding({
          name: user?.name ?? "User",
          city,
          language,
          goal,
          activityLevel,
          age: age ? parseInt(age) : undefined,
          gender: gender || undefined,
          heightCm: heightCm ? parseFloat(heightCm) : undefined,
          weightKg: weightKg ? parseFloat(weightKg) : undefined,
          targetWeightKg: targetWeightKg ? parseFloat(targetWeightKg) : undefined,
          healthFlags,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.replace("/(tabs)");
      } catch (e: any) {
        setLoading(false);
        Alert.alert("Setup Failed", e?.message ?? "Something went wrong. Please try again.");
      }
    }
  };

  const toggleFlag = (flag: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setHealthFlags((prev) => prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag]);
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingTop: insets.top + 16, paddingHorizontal: 24, paddingBottom: 16 },
    progressBg: { height: 4, backgroundColor: colors.muted, borderRadius: 2 },
    progressFill: { height: 4, backgroundColor: colors.primary, borderRadius: 2, width: `${progress}%` },
    stepLabel: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_500Medium", marginTop: 8 },
    scroll: { flex: 1 },
    content: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 32 },
    title: { fontSize: 26, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 8 },
    subtitle: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 28 },
    optionCard: {
      borderWidth: 2, borderColor: colors.border, borderRadius: colors.radius,
      padding: 16, marginBottom: 12, flexDirection: "row", alignItems: "center",
      backgroundColor: colors.card,
    },
    optionSelected: { borderColor: colors.primary, backgroundColor: colors.secondary },
    optionIconBox: {
      width: 40, height: 40, borderRadius: 20, backgroundColor: colors.muted,
      alignItems: "center", justifyContent: "center", marginRight: 12,
    },
    optionIconBoxSelected: { backgroundColor: colors.primary },
    optionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    optionDesc: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2 },
    chip: {
      paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24,
      borderWidth: 1.5, borderColor: colors.border, marginRight: 8, marginBottom: 8,
      backgroundColor: colors.card,
    },
    chipSelected: { borderColor: colors.primary, backgroundColor: colors.secondary },
    chipText: { fontFamily: "Inter_500Medium", fontSize: 14, color: colors.foreground },
    chipTextSelected: { color: colors.primary },
    chipsRow: { flexDirection: "row", flexWrap: "wrap" },
    inputLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 8, marginTop: 16 },
    input: {
      borderWidth: 1.5, borderColor: colors.border, borderRadius: colors.radius,
      paddingHorizontal: 16, paddingVertical: 14, fontSize: 15,
      fontFamily: "Inter_400Regular", color: colors.foreground, backgroundColor: colors.card,
    },
    row: { flexDirection: "row", gap: 12 },
    halfInput: { flex: 1 },
    footer: { paddingHorizontal: 24, paddingBottom: insets.bottom + 16, paddingTop: 16 },
    btn: {
      backgroundColor: canProceed() ? colors.primary : colors.muted,
      borderRadius: colors.radius, paddingVertical: 16, alignItems: "center",
    },
    btnText: {
      color: canProceed() ? colors.primaryForeground : colors.mutedForeground,
      fontFamily: "Inter_700Bold", fontSize: 16,
    },
    backBtn: { paddingVertical: 12, alignItems: "center", marginTop: 8 },
    backText: { color: colors.mutedForeground, fontFamily: "Inter_500Medium" },
    genderRow: { flexDirection: "row", gap: 12 },
    genderBtn: {
      flex: 1, borderWidth: 2, borderColor: colors.border, borderRadius: colors.radius,
      padding: 16, alignItems: "center", backgroundColor: colors.card,
    },
    genderBtnSelected: { borderColor: colors.primary, backgroundColor: colors.secondary },
    genderText: { fontFamily: "Inter_600SemiBold", color: colors.foreground, marginTop: 4 },
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.progressBg}>
          <View style={[s.progressFill]} />
        </View>
        <Text style={s.stepLabel}>Step {step + 1} of {TOTAL_STEPS}</Text>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {step === 0 && (
          <>
            <Text style={s.title}>Where are you from?</Text>
            <Text style={s.subtitle}>We'll personalize your experience for your city</Text>
            <View style={s.chipsRow}>
              {CITIES.map((c) => (
                <TouchableOpacity key={c} style={[s.chip, city === c && s.chipSelected]} onPress={() => { setCity(c); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
                  <Text style={[s.chipText, city === c && s.chipTextSelected]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[s.inputLabel, { marginTop: 28 }]}>Preferred Language</Text>
            <View style={s.chipsRow}>
              {LANGUAGES.map((l) => (
                <TouchableOpacity key={l.id} style={[s.chip, language === l.id && s.chipSelected]} onPress={() => { setLanguage(l.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
                  <Text style={[s.chipText, language === l.id && s.chipTextSelected]}>{l.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {step === 1 && (
          <>
            <Text style={s.title}>What's your goal?</Text>
            <Text style={s.subtitle}>We'll create a plan tailored to you</Text>
            {GOALS.map((g) => (
              <TouchableOpacity
                key={g.id}
                style={[s.optionCard, goal === g.id && s.optionSelected]}
                onPress={() => { setGoal(g.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              >
                <View style={[s.optionIconBox, goal === g.id && s.optionIconBoxSelected]}>
                  <Feather name={g.icon as any} size={20} color={goal === g.id ? "#fff" : colors.mutedForeground} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.optionTitle}>{g.label}</Text>
                  <Text style={s.optionDesc}>{g.desc}</Text>
                </View>
                {goal === g.id && <Feather name="check-circle" size={20} color={colors.primary} />}
              </TouchableOpacity>
            ))}
          </>
        )}

        {step === 2 && (
          <>
            <Text style={s.title}>Activity Level</Text>
            <Text style={s.subtitle}>How active are you on a typical day?</Text>
            {ACTIVITY_LEVELS.map((a) => (
              <TouchableOpacity
                key={a.id}
                style={[s.optionCard, activityLevel === a.id && s.optionSelected]}
                onPress={() => { setActivityLevel(a.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={s.optionTitle}>{a.label}</Text>
                  <Text style={s.optionDesc}>{a.desc}</Text>
                </View>
                {activityLevel === a.id && <Feather name="check-circle" size={20} color={colors.primary} />}
              </TouchableOpacity>
            ))}
          </>
        )}

        {step === 3 && (
          <>
            <Text style={s.title}>About You</Text>
            <Text style={s.subtitle}>We'll calculate your personalized calorie target</Text>
            <Text style={s.inputLabel}>Gender</Text>
            <View style={s.genderRow}>
              {["male", "female"].map((g) => (
                <TouchableOpacity
                  key={g}
                  style={[s.genderBtn, gender === g && s.genderBtnSelected]}
                  onPress={() => { setGender(g); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
                >
                  <Feather name={g === "male" ? "user" : "user"} size={24} color={gender === g ? colors.primary : colors.mutedForeground} />
                  <Text style={[s.genderText, gender === g && { color: colors.primary }]}>
                    {g === "male" ? "Male" : "Female"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={s.inputLabel}>Age</Text>
            <TextInput
              style={s.input} value={age} onChangeText={setAge}
              placeholder="25" placeholderTextColor={colors.mutedForeground}
              keyboardType="number-pad"
            />
            <View style={s.row}>
              <View style={s.halfInput}>
                <Text style={s.inputLabel}>Height (cm)</Text>
                <TextInput
                  style={s.input} value={heightCm} onChangeText={setHeightCm}
                  placeholder="170" placeholderTextColor={colors.mutedForeground}
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={s.halfInput}>
                <Text style={s.inputLabel}>Weight (kg)</Text>
                <TextInput
                  style={s.input} value={weightKg} onChangeText={setWeightKg}
                  placeholder="70" placeholderTextColor={colors.mutedForeground}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
            <Text style={s.inputLabel}>Target Weight (kg)</Text>
            <TextInput
              style={s.input} value={targetWeightKg} onChangeText={setTargetWeightKg}
              placeholder="65" placeholderTextColor={colors.mutedForeground}
              keyboardType="decimal-pad"
            />
          </>
        )}

        {step === 4 && (
          <>
            <Text style={s.title}>Health Conditions</Text>
            <Text style={s.subtitle}>Optional — helps us give safer recommendations</Text>
            <View style={s.chipsRow}>
              {HEALTH_FLAGS.map((flag) => (
                <TouchableOpacity
                  key={flag}
                  style={[s.chip, healthFlags.includes(flag) && s.chipSelected]}
                  onPress={() => toggleFlag(flag)}
                >
                  <Text style={[s.chipText, healthFlags.includes(flag) && s.chipTextSelected]}>{flag}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={[s.chip, { marginTop: 8 }]} onPress={() => setHealthFlags([])}>
              <Text style={s.chipText}>None of the above</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      <View style={s.footer}>
        <TouchableOpacity style={s.btn} onPress={handleNext} disabled={!canProceed() || loading} activeOpacity={0.85}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.btnText}>{step < TOTAL_STEPS - 1 ? "Continue" : "Get Started"}</Text>
          )}
        </TouchableOpacity>
        {step > 0 && (
          <TouchableOpacity style={s.backBtn} onPress={() => { setStep(step - 1); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
            <Text style={s.backText}>Back</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
