import { Feather } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { colors, radius, spacing } from "@/theme";

import { AppText } from "./AppText";

const tones = {
  info: { bg: colors.mintSoft, fg: "forest", icon: "info" },
  success: { bg: colors.mintSoft, fg: "forest", icon: "check-circle" },
  danger: { bg: colors.dangerSoft, fg: "danger", icon: "alert-circle" },
} as const;

/** An inline message about the form or action above or below it. */
export function Notice({ tone = "info", message }: { tone?: keyof typeof tones; message: string }) {
  const { bg, fg, icon } = tones[tone];
  return (
    <View style={[styles.wrap, { backgroundColor: bg }]} accessibilityRole={tone === "danger" ? "alert" : "summary"}>
      <Feather name={icon} size={16} color={colors[fg]} style={styles.icon} />
      <AppText variant="label" color={fg} style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
  icon: { marginTop: 1 },
  text: { flex: 1 },
});
