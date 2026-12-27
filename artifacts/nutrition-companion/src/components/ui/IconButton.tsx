import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";

import { colors, radius } from "@/theme";
import type { ColorName } from "@/theme/colors";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

interface IconButtonProps {
  icon: FeatherName;
  /** Read by screen readers; every icon-only button needs one. */
  label: string;
  onPress?: () => void;
  tone?: "plain" | "mint" | "surface" | "danger" | "primary" | "onPrimary";
  size?: number;
  disabled?: boolean;
}

const tones: Record<NonNullable<IconButtonProps["tone"]>, { bg: string; fg: ColorName }> = {
  plain: { bg: "transparent", fg: "text" },
  mint: { bg: colors.mint, fg: "forest" },
  surface: { bg: colors.surfaceAlt, fg: "text" },
  danger: { bg: colors.dangerSoft, fg: "danger" },
  primary: { bg: colors.forest, fg: "onPrimary" },
  onPrimary: { bg: colors.onPrimarySurface, fg: "onPrimary" },
};

/** Icon-only button with a 44pt touch target. */
export function IconButton({ icon, label, onPress, tone = "plain", size = 44, disabled }: IconButtonProps) {
  const { bg, fg } = tones[tone];
  const slop = Math.max(0, (44 - size) / 2);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={slop}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, backgroundColor: bg },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Feather name={icon} size={Math.round(size * 0.45)} color={colors[fg]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.3 },
});
