import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from "react-native";
import { Link, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [emailFocused, setEmailFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) { setError("Please fill all fields"); return; }
    setLoading(true); setError("");
    try {
      await login(email.trim().toLowerCase(), password);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/");
    } catch (e: any) {
      setError(e.message ?? "Login failed");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally { setLoading(false); }
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: { flexGrow: 1 },
    inner: { flex: 1, paddingHorizontal: 28, paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 },
    logoRow: { alignItems: "center", marginBottom: 48 },
    logoCircle: {
      width: 80, height: 80, borderRadius: 40,
      backgroundColor: colors.primary,
      alignItems: "center", justifyContent: "center", marginBottom: 16,
    },
    logoText: { fontSize: 32, color: "#fff", fontFamily: "Inter_700Bold" },
    appName: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.foreground, textAlign: "center" },
    tagline: { fontSize: 14, color: colors.mutedForeground, textAlign: "center", marginTop: 6, fontFamily: "Inter_400Regular" },
    heading: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 8 },
    subheading: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 32 },
    label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 8 },
    inputRow: {
      flexDirection: "row", alignItems: "center",
      borderWidth: 1.5, borderColor: colors.border, borderRadius: colors.radius,
      backgroundColor: colors.card, marginBottom: 20,
    },
    inputRowFocused: { borderColor: colors.primary },
    input: {
      flex: 1, paddingHorizontal: 16, paddingVertical: 14,
      fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground,
    },
    eyeBtn: { paddingHorizontal: 14, paddingVertical: 14 },
    forgotRow: { alignItems: "flex-end", marginTop: -12, marginBottom: 20 },
    forgotText: { fontSize: 13, color: colors.primary, fontFamily: "Inter_500Medium" },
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
    footer: { flexDirection: "row", justifyContent: "center", marginTop: 24 },
    footerText: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
    footerLink: { fontSize: 14, color: colors.primary, fontFamily: "Inter_600SemiBold" },
  });

  return (
    <View style={s.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={s.inner}>
            <View style={s.logoRow}>
              <View style={s.logoCircle}>
                <Text style={s.logoText}>S</Text>
              </View>
              <Text style={s.appName}>SehatAI Coach</Text>
              <Text style={s.tagline}>Your Pakistani Nutrition Guide</Text>
            </View>

            <Text style={s.heading}>Welcome Back</Text>
            <Text style={s.subheading}>Sign in to continue your health journey</Text>

            {!!error && (
              <View style={s.errorBox}>
                <Text style={s.errorText}>{error}</Text>
              </View>
            )}

            <Text style={s.label}>Email</Text>
            <View style={[s.inputRow, emailFocused && s.inputRowFocused]}>
              <TextInput
                style={s.input}
                value={email} onChangeText={setEmail}
                placeholder="you@example.com" placeholderTextColor={colors.mutedForeground}
                keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                onFocus={() => setEmailFocused(true)} onBlur={() => setEmailFocused(false)}
              />
            </View>

            <Text style={s.label}>Password</Text>
            <View style={[s.inputRow, passFocused && s.inputRowFocused]}>
              <TextInput
                style={s.input}
                value={password} onChangeText={setPassword}
                placeholder="Min 8 characters" placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPass}
                onFocus={() => setPassFocused(true)} onBlur={() => setPassFocused(false)}
              />
              <TouchableOpacity style={s.eyeBtn} onPress={() => setShowPass((v) => !v)} activeOpacity={0.7}>
                <Feather name={showPass ? "eye-off" : "eye"} size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={s.forgotRow} onPress={() => router.push("/(auth)/forgot-password")}>
              <Text style={s.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity style={s.btn} onPress={handleLogin} disabled={loading} activeOpacity={0.8}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Sign In</Text>}
            </TouchableOpacity>

            <View style={s.footer}>
              <Text style={s.footerText}>Don't have an account? </Text>
              <Link href="/(auth)/register" asChild>
                <TouchableOpacity><Text style={s.footerLink}>Create Account</Text></TouchableOpacity>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
