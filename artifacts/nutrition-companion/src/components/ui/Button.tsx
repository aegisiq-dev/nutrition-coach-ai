import { Feather } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from "react-native";

import { colors, radius, spacing } from "@/theme";

import { AppText } from "./AppText";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

interface ButtonProps extends Omit<PressableProps, "children" | "style"> {
  label: string;
  variant?: "primary" | "secondary" | "ghost";
  icon?: FeatherName;
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({ label, variant = "primary", icon, loading, fullWidth, disabled, ...rest }: ButtonProps) {
  const foreground = variant === "primary" ? "onPrimary" : "forest";
  const inactive = disabled || loading;
  return (
    <Pressable
      {...rest}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        fullWidth && styles.fullWidth,
        pressed && styles.pressed,
        inactive && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors[foreground]} />
      ) : icon ? (
        <Feather name={icon} size={17} color={colors[foreground]} />
      ) : null}
      <AppText variant="bodyMedium" color={foreground}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  fullWidth: { alignSelf: "stretch" },
  primary: { backgroundColor: colors.forest },
  secondary: { backgroundColor: colors.mint },
  ghost: { backgroundColor: "transparent" },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.5 },
});
