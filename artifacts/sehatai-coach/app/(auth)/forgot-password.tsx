import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";

const BASE_URL = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

export default function ForgotPasswordScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState("+92");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSendOtp = async () => {
    const trimmed = phone.trim();
    if (!trimmed || trimmed.length < 10) {
      setError("Enter a valid phone number with country code");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const resp = await fetch(`${BASE_URL}/api/v1/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: trimmed }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error ?? "Failed to send OTP");
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.push({ pathname: "/(auth)/verify-otp", params: { phone: trimmed, devOtp: data.devOtp ?? "" } });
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
    label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 8 },
    inputRow: {
      flexDirection: "row", alignItems: "center",
      borderWidth: 1.5, borderColor: colors.border, borderRadius: colors.radius,
      backgroundColor: colors.card, marginBottom: 8,
    },
    inputRowFocused: { borderColor: colors.primary },
    flagChip: {
      paddingHorizontal: 14, paddingVertical: 14,
      borderRightWidth: 1, borderRightColor: colors.border,
    },
    flagText: { fontSize: 20 },
    input: {
      flex: 1, paddingHorizontal: 14, paddingVertical: 14,
      fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground,
    },
    hint: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 24 },
    btn: {
      backgroundColor: colors.primary, borderRadius: colors.radius,
      paddingVertical: 16, alignItems: "center", marginTop: 8,
    },
    btnText: { color: colors.primaryForeground, fontFamily: "Inter_700Bold", fontSize: 16 },
    errorBox: {
      backgroundColor: "#FFEBEE", borderRadius: 8, padding: 12,
      marginBottom: 16, borderLeftWidth: 3, borderLeftColor: colors.destructive,
    },
    errorText: { color: colors.destructive, fontFamily: "Inter_500Medium", fontSize: 13 },
    channelRow: { flexDirection: "row", gap: 8, marginBottom: 24 },
    channelBadge: {
      flexDirection: "row", alignItems: "center", gap: 6,
      paddingHorizontal: 12, paddingVertical: 6,
      borderRadius: 20, backgroundColor: colors.muted,
    },
    channelText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
  });

  const [focused, setFocused] = useState(false);

  return (
    <View style={s.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={s.inner}>
            <TouchableOpacity style={s.back} onPress={() => router.back()}>
              <Feather name="arrow-left" size={24} color={colors.foreground} />
            </TouchableOpacity>

            <View style={s.iconCircle}>
              <Feather name="lock" size={28} color={colors.primary} />
            </View>

            <Text style={s.heading}>Forgot Password?</Text>
            <Text style={s.subheading}>
              Enter your registered phone number. We'll send you a one-time code to reset your password.
            </Text>

            <View style={s.channelRow}>
              <View style={s.channelBadge}>
                <Feather name="message-square" size={12} color={colors.mutedForeground} />
                <Text style={s.channelText}>SMS</Text>
              </View>
              <View style={s.channelBadge}>
                <Feather name="smartphone" size={12} color={colors.mutedForeground} />
                <Text style={s.channelText}>WhatsApp</Text>
              </View>
            </View>

            {!!error && (
              <View style={s.errorBox}>
                <Text style={s.errorText}>{error}</Text>
              </View>
            )}

            <Text style={s.label}>Phone Number</Text>
            <View style={[s.inputRow, focused && s.inputRowFocused]}>
              <View style={s.flagChip}>
                <Text style={s.flagText}>🇵🇰</Text>
              </View>
              <TextInput
                style={s.input}
                value={phone}
                onChangeText={setPhone}
                placeholder="+92 300 1234567"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="phone-pad"
                autoComplete="tel"
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
              />
            </View>
            <Text style={s.hint}>Include country code, e.g. +92 for Pakistan</Text>

            <TouchableOpacity style={s.btn} onPress={handleSendOtp} disabled={loading} activeOpacity={0.8}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Send OTP</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
