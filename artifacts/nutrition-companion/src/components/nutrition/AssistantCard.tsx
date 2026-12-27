import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { colors, gradients, radius, shadows, spacing } from "@/theme";

interface AssistantCardProps {
  greeting: string;
  dateLabel: string;
  /** The one thing the assistant wants the user to know right now. */
  headline: string;
  detail?: string;
  onLogMeal: () => void;
}

/** Home hero: the assistant speaks first, then offers the fastest way to log. */
export function AssistantCard({ greeting, dateLabel, headline, detail, onLogMeal }: AssistantCardProps) {
  return (
    <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.mark}>
          <Feather name="feather" size={16} color={colors.forest} />
        </View>
        <View style={styles.flex}>
          <AppText variant="label" color="onPrimary">
            {greeting}
          </AppText>
          <AppText variant="caption" color="onPrimaryMuted">
            {dateLabel}
          </AppText>
        </View>
      </View>

      <AppText variant="title" color="onPrimary" style={styles.headline}>
        {headline}
      </AppText>
      {detail ? <AppText color="onPrimaryMuted">{detail}</AppText> : null}

      <Pressable
        onPress={onLogMeal}
        accessibilityRole="button"
        accessibilityLabel="Log a meal"
        style={({ pressed }) => [styles.prompt, pressed && styles.pressed]}
      >
        <AppText color="onPrimaryMuted" style={styles.flex}>
          What did you eat?
        </AppText>
        <View style={styles.promptIcon}>
          <Feather name="camera" size={16} color={colors.onPrimary} />
        </View>
        <View style={styles.promptIcon}>
          <Feather name="mic" size={16} color={colors.onPrimary} />
        </View>
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: spacing.xl, gap: spacing.sm, ...shadows.raised },
  topRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.sm },
  mark: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  flex: { flex: 1 },
  headline: { fontSize: 24, lineHeight: 30 },
  prompt: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.onPrimarySurface,
    borderRadius: radius.pill,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    minHeight: 52,
  },
  promptIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.onPrimarySurface,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.85 },
});
