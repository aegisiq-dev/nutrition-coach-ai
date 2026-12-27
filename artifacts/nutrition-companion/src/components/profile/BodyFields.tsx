import { StyleSheet, View } from "react-native";

import { TextField } from "@/components/ui";
import type { WeightUnit } from "@/models";
import { spacing } from "@/theme";

import type { SectionProps } from "./types";

export function BodyFields({ form, onChange, errors, unit = "kg" }: SectionProps & { unit?: WeightUnit }) {
  return (
    <>
      <View style={styles.row}>
        <View style={styles.flex}>
          <TextField
            label="Current weight"
            value={form.weight}
            onChangeText={(weight) => onChange({ weight })}
            error={errors.weight}
            keyboardType="decimal-pad"
            suffix={unit}
            maxLength={6}
          />
        </View>
        <View style={styles.flex}>
          <TextField
            label="Height"
            value={form.height}
            onChangeText={(height) => onChange({ height })}
            error={errors.height}
            keyboardType="decimal-pad"
            suffix="cm"
            maxLength={5}
          />
        </View>
      </View>
      <TextField
        label="Target weight"
        value={form.targetWeight}
        onChangeText={(targetWeight) => onChange({ targetWeight })}
        error={errors.targetWeight}
        keyboardType="decimal-pad"
        suffix={unit}
        maxLength={6}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.md },
  flex: { flex: 1 },
});
