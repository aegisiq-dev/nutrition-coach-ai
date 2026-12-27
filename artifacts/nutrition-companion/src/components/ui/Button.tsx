import { Feather } from "@expo/vector-icons";
import { ActivityIndicator, StyleSheet } from "react-native";

import { colors, radius, spacing } from "@/theme";

import { AppText } from "./AppText";
import { PressableScale } from "./PressableScale";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "sm";
  icon?: FeatherName;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}

const foregrounds = { primary: "onPrimary", secondary: "forest", ghost: "forest", danger: "danger" } as const;

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  loading,
  disabled,
  accessibilityLabel,
}: ButtonProps) {
  const foreground = foregrounds[variant];
  const inactive = disabled || loading;
  return (
    <PressableScale
      onPress={onPress}
      disabled={inactive}
      hitSlop={size === "sm" ? 6 : 0}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={[styles.base, styles[size], styles[variant], inactive && styles.disabled]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors[foreground]} />
      ) : icon ? (
        <Feather name={icon} size={size === "sm" ? 15 : 17} color={colors[foreground]} />
      ) : null}
      <AppText variant={size === "sm" ? "label" : "bodyMedium"} color={foreground}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  md: { minHeight: 50, paddingHorizontal: spacing.xl },
  sm: { minHeight: 38, paddingHorizontal: spacing.lg },
  primary: { backgroundColor: colors.forest },
  secondary: { backgroundColor: colors.mint },
  ghost: { backgroundColor: "transparent" },
  danger: { backgroundColor: colors.dangerSoft },
  disabled: { opacity: 0.45 },
});
