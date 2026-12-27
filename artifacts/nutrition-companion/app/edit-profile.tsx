import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button, Screen, StackHeader, TextField } from "@/components/ui";
import { convertWeight, weightToKg } from "@/lib/format";
import { useProfileStore } from "@/store/useProfileStore";
import { spacing } from "@/theme";

type Field = "name" | "age" | "height" | "weight" | "targetWeight" | "calories";

const parse = (text: string) => Number(text.replace(",", "."));

export default function EditProfileScreen() {
  const router = useRouter();
  const profile = useProfileStore((s) => s.profile);
  const update = useProfileStore((s) => s.update);
  const unit = profile.weightUnit;

  const [values, setValues] = useState<Record<Field, string>>({
    name: profile.name,
    age: String(profile.age),
    height: String(profile.heightCm),
    weight: convertWeight(profile.weightKg, unit).toFixed(1),
    targetWeight: convertWeight(profile.targetWeightKg, unit).toFixed(1),
    calories: String(profile.dailyCalorieTarget),
  });
  const [submitted, setSubmitted] = useState(false);
  const set = (field: Field) => (text: string) => setValues((current) => ({ ...current, [field]: text }));

  const minWeight = unit === "kg" ? 25 : 55;
  const maxWeight = unit === "kg" ? 300 : 660;
  const inRange = (text: string, min: number, max: number) => {
    const n = parse(text);
    return Number.isFinite(n) && n >= min && n <= max;
  };
  const errors: Partial<Record<Field, string>> = {
    name: values.name.trim() ? undefined : "Enter a name",
    age: inRange(values.age, 13, 110) ? undefined : "Enter an age between 13 and 110",
    height: inRange(values.height, 100, 250) ? undefined : "Enter a height between 100 and 250 cm",
    weight: inRange(values.weight, minWeight, maxWeight) ? undefined : `Enter a weight between ${minWeight} and ${maxWeight} ${unit}`,
    targetWeight: inRange(values.targetWeight, minWeight, maxWeight)
      ? undefined
      : `Enter a weight between ${minWeight} and ${maxWeight} ${unit}`,
    calories: inRange(values.calories, 1000, 5000) ? undefined : "Enter a target between 1,000 and 5,000 kcal",
  };
  const shown = (field: Field) => (submitted ? errors[field] : undefined);

  const save = () => {
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    update({
      name: values.name.trim(),
      age: Math.round(parse(values.age)),
      heightCm: Math.round(parse(values.height)),
      weightKg: weightToKg(parse(values.weight), unit),
      targetWeightKg: weightToKg(parse(values.targetWeight), unit),
      dailyCalorieTarget: Math.round(parse(values.calories)),
    });
    if (router.canGoBack()) router.back();
    else router.replace("/profile");
  };

  return (
    <Screen header={<StackHeader title="Edit profile" />}>
      <TextField label="Name" value={values.name} onChangeText={set("name")} error={shown("name")} autoCapitalize="words" returnKeyType="next" />
      <View style={styles.row}>
        <View style={styles.flex}>
          <TextField label="Age" value={values.age} onChangeText={set("age")} error={shown("age")} keyboardType="number-pad" suffix="years" />
        </View>
        <View style={styles.flex}>
          <TextField label="Height" value={values.height} onChangeText={set("height")} error={shown("height")} keyboardType="number-pad" suffix="cm" />
        </View>
      </View>
      <View style={styles.row}>
        <View style={styles.flex}>
          <TextField label="Weight" value={values.weight} onChangeText={set("weight")} error={shown("weight")} keyboardType="decimal-pad" suffix={unit} />
        </View>
        <View style={styles.flex}>
          <TextField
            label="Target weight"
            value={values.targetWeight}
            onChangeText={set("targetWeight")}
            error={shown("targetWeight")}
            keyboardType="decimal-pad"
            suffix={unit}
          />
        </View>
      </View>
      <TextField
        label="Daily calorie target"
        value={values.calories}
        onChangeText={set("calories")}
        error={shown("calories")}
        keyboardType="number-pad"
        suffix="kcal"
      />
      <Button label="Save" icon="check" onPress={save} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.md },
  flex: { flex: 1 },
});
