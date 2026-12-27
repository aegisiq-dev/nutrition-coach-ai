import { Feather } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { colors, fonts, radius, spacing } from "@/theme";

import { AppText } from "./AppText";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

interface BadgeProps {
  label: string;
  tone?: "mint" | "warning" | "muted";
  icon?: FeatherName;
}

const toneStyles = {
  mint: { bg: colors.mint, fg: "forest" },
  warning: { bg: colors.warningSoft, fg: "warning" },
  muted: { bg: colors.surfaceAlt, fg: "textMuted" },
} as const;

export function Badge({ label, tone = "mint", icon }: BadgeProps) {
  const { bg, fg } = toneStyles[tone];
  return (
    <View style={[styles.base, { backgroundColor: bg }]}>
      {icon ? <Feather name={icon} size={12} color={colors[fg]} /> : null}
      <AppText variant="caption" color={fg} style={styles.text}>
        {label}
      </AppText>
    </View>
  );
}

/** Shown wherever a screen is rendering bundled demonstration data instead of the user's own. */
export function SampleDataBadge({ label = "Demo data" }: { label?: string }) {
  return <Badge label={label} tone="warning" icon="info" />;
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  text: { fontFamily: fonts.bodyMedium },
});
