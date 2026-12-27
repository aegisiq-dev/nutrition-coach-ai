import { StyleSheet, View } from "react-native";

import { colors, radius, spacing } from "@/theme";

import { AppText } from "./AppText";
import { IconButton } from "./IconButton";

interface QuantityStepperProps {
  value: number;
  /** Used in the buttons' screen-reader labels, e.g. "Roti". */
  name: string;
  onChange: (value: number) => void;
  /** Called instead of going below one; without it the amount simply stops at one. */
  onRemove?: () => void;
  max?: number;
}

export function QuantityStepper({ value, name, onChange, onRemove, max = 50 }: QuantityStepperProps) {
  const atMinimum = value <= 1;
  const removes = atMinimum && onRemove !== undefined;
  return (
    <View style={styles.wrap}>
      <IconButton
        icon={removes ? "trash-2" : "minus"}
        label={removes ? `Remove ${name}` : `One less ${name}`}
        tone={removes ? "danger" : "surface"}
        size={36}
        disabled={atMinimum && !removes}
        onPress={() => (atMinimum ? onRemove?.() : onChange(value - 1))}
      />
      <AppText variant="bodyMedium" style={styles.value} accessibilityLabel={`${value} servings of ${name}`}>
        {value}
      </AppText>
      <IconButton
        icon="plus"
        label={`One more ${name}`}
        tone="mint"
        size={36}
        disabled={value >= max}
        onPress={() => onChange(value + 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
  },
  value: { minWidth: 22, textAlign: "center" },
});
