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

export default function RegisterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+92");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async () => {
    if (!name || !email || !password) { setError("Please fill name, email and password"); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters"); return; }
    setLoading(true); setError("");
    try {
      await register(name.trim(), email.trim().toLowerCase(), password, phone.trim() || undefined);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/onboarding");
    } catch (e: any) {
      setError(e.message ?? "Registration failed");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally { setLoading(false); }
  };

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: { flexGrow: 1 },
    inner: { flex: 1, paddingHorizontal: 28, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 },
    logoRow: { alignItems: "center", marginBottom: 36 },
    logoCircle: {
      width: 64, height: 64, borderRadius: 32,
      backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginBottom: 12,
    },
    logoText: { fontSize: 26, color: "#fff", fontFamily: "Inter_700Bold" },
    heading: { fontSize: 26, fontFamily: "Inter_700Bold", color: colors.foreground, marginBottom: 6 },
    subheading: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 28 },
    label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 8 },
    optionalLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 8 },
    optionalBadge: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    inputRow: {
      flexDirection: "row", alignItems: "center",
      borderWidth: 1.5, borderColor: colors.border, borderRadius: colors.radius,
      backgroundColor: colors.card, marginBottom: 18,
    },
    inputRowFocused: { borderColor: colors.primary },
    input: {
      flex: 1, paddingHorizontal: 16, paddingVertical: 14,
      fontSize: 15, fontFamily: "Inter_400Regular", color: colors.foreground,
    },
    eyeBtn: { paddingHorizontal: 14, paddingVertical: 14 },
    phoneFlag: {
      paddingHorizontal: 12, paddingVertical: 14,
      borderRightWidth: 1, borderRightColor: colors.border,
    },
    flagText: { fontSize: 18 },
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
    footer: { flexDirection: "row", justifyContent: "center", marginTop: 20 },
    footerText: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
    footerLink: { fontSize: 14, color: colors.primary, fontFamily: "Inter_600SemiBold" },
    phoneHint: { fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: -12, marginBottom: 18 },
  });

  const [nameFocused, setNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [phoneFocused, setPhoneFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);

  return (
    <View style={s.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={s.inner}>
            <View style={s.logoRow}>
              <View style={s.logoCircle}>
                <Text style={s.logoText}>S</Text>
              </View>
            </View>

            <Text style={s.heading}>Create Account</Text>
            <Text style={s.subheading}>Start your personalized Pakistani nutrition journey</Text>

            {!!error && (
              <View style={s.errorBox}>
                <Text style={s.errorText}>{error}</Text>
              </View>
            )}

            <Text style={s.label}>Full Name</Text>
            <View style={[s.inputRow, nameFocused && s.inputRowFocused]}>
              <TextInput
                style={s.input} value={name} onChangeText={setName}
                placeholder="Ali Hassan" placeholderTextColor={colors.mutedForeground}
                autoCapitalize="words"
                onFocus={() => setNameFocused(true)} onBlur={() => setNameFocused(false)}
              />
            </View>

            <Text style={s.label}>Email</Text>
            <View style={[s.inputRow, emailFocused && s.inputRowFocused]}>
              <TextInput
                style={s.input} value={email} onChangeText={setEmail}
                placeholder="ali@example.com" placeholderTextColor={colors.mutedForeground}
                keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                onFocus={() => setEmailFocused(true)} onBlur={() => setEmailFocused(false)}
              />
            </View>

            <Text style={s.optionalLabel}>
              Phone Number <Text style={s.optionalBadge}>(for password reset)</Text>
            </Text>
            <View style={[s.inputRow, phoneFocused && s.inputRowFocused]}>
              <View style={s.phoneFlag}>
                <Text style={s.flagText}>🇵🇰</Text>
              </View>
              <TextInput
                style={s.input} value={phone} onChangeText={setPhone}
                placeholder="+92 300 1234567" placeholderTextColor={colors.mutedForeground}
                keyboardType="phone-pad"
                onFocus={() => setPhoneFocused(true)} onBlur={() => setPhoneFocused(false)}
              />
            </View>
            <Text style={s.phoneHint}>Used to recover your account if you forget your password</Text>

            <Text style={s.label}>Password</Text>
            <View style={[s.inputRow, passFocused && s.inputRowFocused]}>
              <TextInput
                style={s.input} value={password} onChangeText={setPassword}
                placeholder="Min 8 characters" placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPass}
                onFocus={() => setPassFocused(true)} onBlur={() => setPassFocused(false)}
              />
              <TouchableOpacity style={s.eyeBtn} onPress={() => setShowPass((v) => !v)} activeOpacity={0.7}>
                <Feather name={showPass ? "eye-off" : "eye"} size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={s.btn} onPress={handleRegister} disabled={loading} activeOpacity={0.8}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Create Account</Text>}
            </TouchableOpacity>

            <View style={s.footer}>
              <Text style={s.footerText}>Already have an account? </Text>
              <Link href="/(auth)/login" asChild>
                <TouchableOpacity><Text style={s.footerLink}>Sign In</Text></TouchableOpacity>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
