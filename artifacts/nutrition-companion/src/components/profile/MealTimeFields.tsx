import { StyleSheet, View } from "react-native";

import { FieldGroup, TextField } from "@/components/ui";
import { MEAL_TIME_LABELS } from "@/models";
import { spacing } from "@/theme";

import type { SectionProps } from "./types";

const fields = [
  { key: "breakfastTime", label: MEAL_TIME_LABELS.breakfast, placeholder: "08:00" },
  { key: "lunchTime", label: MEAL_TIME_LABELS.lunch, placeholder: "13:30" },
  { key: "dinnerTime", label: MEAL_TIME_LABELS.dinner, placeholder: "20:30" },
] as const;

export function MealTimeFields({ form, onChange, errors }: SectionProps) {
  const error = fields.map((field) => errors[field.key]).find(Boolean);
  return (
    <FieldGroup label="Preferred meal times" error={error} hint="Optional. 24-hour time, like 08:30">
      <View style={styles.row}>
        {fields.map((field) => (
          <View key={field.key} style={styles.flex}>
            <TextField
              label={field.label}
              placeholder={field.placeholder}
              value={form[field.key]}
              onChangeText={(text) => onChange({ [field.key]: text })}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              error={errors[field.key] ? " " : undefined}
            />
          </View>
        ))}
      </View>
    </FieldGroup>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
});
