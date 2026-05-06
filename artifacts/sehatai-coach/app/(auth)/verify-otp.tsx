import React, { useState, useRef, useEffect } from "react";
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
const OTP_LENGTH = 6;

export default function VerifyOtpScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { phone, devOtp } = useLocalSearchParams<{ phone: string; devOtp: string }>();

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendTimer, setResendTimer] = useState(60);
  const refs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (devOtp) {
      const digits = devOtp.split("").slice(0, OTP_LENGTH);
      setOtp([...digits, ...Array(OTP_LENGTH - digits.length).fill("")]);
    }
  }, [devOtp]);

  useEffect(() => {
    const interval = setInterval(() => {
      setResendTimer((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleChange = (val: string, idx: number) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[idx] = val.slice(-1);
    setOtp(next);
    if (val && idx < OTP_LENGTH - 1) refs.current[idx + 1]?.focus();
  };

  const handleKeyPress = (e: any, idx: number) => {
    if (e.nativeEvent.key === "Backspace" && !otp[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length < OTP_LENGTH) {
      setError("Enter the complete 6-digit code");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const resp = await fetch(`${BASE_URL}/api/v1/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp: code }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error ?? "Invalid or expired OTP");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace({ pathname: "/(auth)/reset-password", params: { resetToken: data.resetToken, phone } });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    try {
      await fetch(`${BASE_URL}/api/v1/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      setResendTimer(60);
      setOtp(["", "", "", "", "", ""]);
      refs.current[0]?.focus();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
  };

  const maskedPhone = phone ? `${phone.slice(0, 4)}****${phone.slice(-3)}` : "";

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
    otpRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
    otpBox: {
      width: 48, height: 56, borderWidth: 2, borderColor: colors.border,
      borderRadius: colors.radius, alignItems: "center", justifyContent: "center",
      backgroundColor: colors.card,
    },
    otpBoxFilled: { borderColor: colors.primary, backgroundColor: colors.secondary },
    otpInput: {
      width: 48, height: 56, textAlign: "center", fontSize: 22,
      fontFamily: "Inter_700Bold", color: colors.foreground,
    },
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
    resendRow: { flexDirection: "row", justifyContent: "center", marginTop: 20, alignItems: "center" },
    resendText: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
    resendLink: { fontSize: 14, color: colors.primary, fontFamily: "Inter_600SemiBold" },
    resendDisabled: { color: colors.mutedForeground },
    devNote: {
      backgroundColor: colors.muted, borderRadius: 8, padding: 12,
      marginBottom: 16, flexDirection: "row", alignItems: "center", gap: 8,
    },
    devNoteText: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", flex: 1 },
  });

  return (
    <View style={s.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={s.inner}>
            <TouchableOpacity style={s.back} onPress={() => router.back()}>
              <Feather name="arrow-left" size={24} color={colors.foreground} />
            </TouchableOpacity>

            <View style={s.iconCircle}>
              <Feather name="shield" size={28} color={colors.primary} />
            </View>

            <Text style={s.heading}>Enter OTP</Text>
            <Text style={s.subheading}>
              We sent a 6-digit code to{"\n"}<Text style={{ fontFamily: "Inter_600SemiBold", color: colors.foreground }}>{maskedPhone}</Text>
            </Text>

            {!!devOtp && (
              <View style={s.devNote}>
                <Feather name="info" size={14} color={colors.mutedForeground} />
                <Text style={s.devNoteText}>Dev mode: OTP pre-filled. Add Twilio credentials to send real messages.</Text>
              </View>
            )}

            {!!error && (
              <View style={s.errorBox}>
                <Text style={s.errorText}>{error}</Text>
              </View>
            )}

            <View style={s.otpRow}>
              {otp.map((digit, idx) => (
                <View key={idx} style={[s.otpBox, digit ? s.otpBoxFilled : null]}>
                  <TextInput
                    ref={(r) => { refs.current[idx] = r; }}
                    style={s.otpInput}
                    value={digit}
                    onChangeText={(v) => handleChange(v, idx)}
                    onKeyPress={(e) => handleKeyPress(e, idx)}
                    keyboardType="number-pad"
                    maxLength={1}
                    selectTextOnFocus
                  />
                </View>
              ))}
            </View>

            <TouchableOpacity style={s.btn} onPress={handleVerify} disabled={loading} activeOpacity={0.8}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Verify OTP</Text>}
            </TouchableOpacity>

            <View style={s.resendRow}>
              <Text style={s.resendText}>Didn't receive it? </Text>
              <TouchableOpacity onPress={handleResend} disabled={resendTimer > 0}>
                <Text style={[s.resendLink, resendTimer > 0 && s.resendDisabled]}>
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend OTP"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
