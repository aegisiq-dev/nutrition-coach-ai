import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";

const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

export default function ResetPasswordScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { resetToken } = useLocalSearchParams<{ resetToken: string }>();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleReset = async () => {
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const resp = await fetch(`${BASE_URL}/api/v1/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetToken, newPassword: password }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error ?? "Failed to reset password");
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setDone(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: { flexGrow: 1 },
    inner: { flex: 1, paddingHorizontal: 28, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 },
    back: { marginBottom: 32 },
    iconCircle: {
      width: 64, height: 64, borderRadius: 32,
      backgroundColor: colors.secondary, alignItems: "center", justifyContent: "center", marginBottom: 20,
    },
    heading: { fontSize: 26, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 8 },
    subheading: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 32, lineHeight: 22 },
    label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 8, marginTop: 16 },
    inputRow: {
      flexDirection: "row", alignItems: "center",
      borderWidth: 1.5, borderColor: colors.border, borderRadius: colors.radius,
      backgroundColor: colors.card, marginBottom: 4,
    },
    inputRowFocused: { borderColor: colors.primary },
    input: {
      flex: 1, paddingHorizontal: 16, paddingVertical: 14,
      fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground,
    },
    eyeBtn: { paddingHorizontal: 14, paddingVertical: 14 },
    btn: {
      backgroundColor: colors.primary, borderRadius: colors.radius,
      paddingVertical: 16, alignItems: "center", marginTop: 24,
    },
    btnText: { color: colors.primaryForeground, fontFamily: "Inter_700Bold", fontSize: 16 },
    errorBox: {
      backgroundColor: "#FFEBEE", borderRadius: 8, padding: 12,
      marginBottom: 16, borderLeftWidth: 3, borderLeftColor: colors.destructive,
    },
    errorText: { color: colors.destructive, fontFamily: "Inter_500Medium", fontSize: 13 },
    successBox: { flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 60 },
    successCircle: {
      width: 80, height: 80, borderRadius: 40,
      backgroundColor: "#E8F5E9", alignItems: "center", justifyContent: "center", marginBottom: 24,
    },
    successTitle: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 8, textAlign: "center" },
    successSub: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", textAlign: "center", marginBottom: 32, lineHeight: 22 },
    successBtn: {
      backgroundColor: colors.primary, borderRadius: colors.radius,
      paddingVertical: 16, paddingHorizontal: 40, alignItems: "center",
    },
  });

  if (done) {
    return (
      <View style={[s.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={s.successBox}>
          <View style={s.successCircle}>
            <Feather name="check" size={36} color="#4CAF50" />
          </View>
          <Text style={s.successTitle}>Password Reset!</Text>
          <Text style={s.successSub}>Your password has been updated successfully. Sign in with your new password.</Text>
          <TouchableOpacity style={s.successBtn} onPress={() => router.replace("/(auth)/login")} activeOpacity={0.8}>
            <Text style={s.btnText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const [passFocused, setPassFocused] = useState(false);
  const [confirmFocused, setConfirmFocused] = useState(false);

  return (
    <View style={s.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={s.inner}>
            <TouchableOpacity style={s.back} onPress={() => router.back()}>
              <Feather name="arrow-left" size={24} color={colors.foreground} />
            </TouchableOpacity>

            <View style={s.iconCircle}>
              <Feather name="key" size={28} color={colors.primary} />
            </View>

            <Text style={s.heading}>New Password</Text>
            <Text style={s.subheading}>Choose a strong password you haven't used before.</Text>

            {!!error && (
              <View style={s.errorBox}>
                <Text style={s.errorText}>{error}</Text>
              </View>
            )}

            <Text style={s.label}>New Password</Text>
            <View style={[s.inputRow, passFocused && s.inputRowFocused]}>
              <TextInput
                style={s.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Min 8 characters"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPass}
                onFocus={() => setPassFocused(true)}
                onBlur={() => setPassFocused(false)}
              />
              <TouchableOpacity style={s.eyeBtn} onPress={() => setShowPass((v) => !v)}>
                <Feather name={showPass ? "eye-off" : "eye"} size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            <Text style={s.label}>Confirm Password</Text>
            <View style={[s.inputRow, confirmFocused && s.inputRowFocused]}>
              <TextInput
                style={s.input}
                value={confirm}
                onChangeText={setConfirm}
                placeholder="Repeat password"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showConfirm}
                onFocus={() => setConfirmFocused(true)}
                onBlur={() => setConfirmFocused(false)}
              />
              <TouchableOpacity style={s.eyeBtn} onPress={() => setShowConfirm((v) => !v)}>
                <Feather name={showConfirm ? "eye-off" : "eye"} size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={s.btn} onPress={handleReset} disabled={loading} activeOpacity={0.8}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Reset Password</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
