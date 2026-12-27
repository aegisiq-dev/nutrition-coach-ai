import { Pressable, StyleSheet } from "react-native";

import { colors, radius, spacing } from "@/theme";

import { AppText } from "./AppText";

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}

export function Chip({ label, selected = false, onPress }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.base, selected ? styles.selected : styles.idle]}
    >
      <AppText variant="label" color={selected ? "onPrimary" : "text"}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.pill },
  idle: { backgroundColor: colors.surfaceAlt },
  selected: { backgroundColor: colors.forest },
});
