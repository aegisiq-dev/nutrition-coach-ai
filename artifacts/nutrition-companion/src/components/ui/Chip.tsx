import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";

import { colors, radius, spacing } from "@/theme";

import { AppText } from "./AppText";

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** Multi-select chips show a tick when chosen. */
  multi?: boolean;
}

export function Chip({ label, selected = false, onPress, multi }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      hitSlop={4}
      accessibilityRole={multi ? "checkbox" : "button"}
      accessibilityLabel={label}
      accessibilityState={multi ? { checked: selected } : { selected }}
      aria-checked={multi ? selected : undefined}
      aria-selected={multi ? undefined : selected}
      style={({ pressed }) => [styles.base, selected ? styles.selected : styles.idle, pressed && styles.pressed]}
    >
      {multi && selected ? <Feather name="check" size={14} color={colors.onPrimary} /> : null}
      <AppText variant="label" color={selected ? "onPrimary" : "text"}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    borderWidth: 1,
  },
  idle: { backgroundColor: colors.surface, borderColor: colors.border },
  selected: { backgroundColor: colors.forest, borderColor: colors.forest },
  pressed: { opacity: 0.7 },
});
