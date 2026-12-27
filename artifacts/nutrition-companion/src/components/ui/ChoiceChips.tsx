import { StyleSheet, View } from "react-native";

import { spacing } from "@/theme";

import { Chip } from "./Chip";

interface ChoiceChipsProps<T extends string> {
  /** value → label, in display order. */
  options: Record<T, string>;
  value: T | null;
  onChange: (value: T) => void;
}

/** Pick exactly one. */
export function ChoiceChips<T extends string>({ options, value, onChange }: ChoiceChipsProps<T>) {
  return (
    <View style={styles.row}>
      {(Object.keys(options) as T[]).map((option) => (
        <Chip key={option} label={options[option]} selected={value === option} onPress={() => onChange(option)} />
      ))}
    </View>
  );
}

interface MultiChipsProps {
  options: readonly string[];
  values: readonly string[];
  onToggle: (value: string) => void;
}

/** Pick any number. */
export function MultiChips({ options, values, onToggle }: MultiChipsProps) {
  return (
    <View style={styles.row}>
      {options.map((option) => (
        <Chip key={option} multi label={option} selected={values.includes(option)} onPress={() => onToggle(option)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm } });
