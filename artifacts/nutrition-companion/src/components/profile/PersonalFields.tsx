import { StyleSheet, View } from "react-native";

import { ChoiceChips, FieldGroup, TextField } from "@/components/ui";
import { GENDER_LABELS, LANGUAGE_LABELS } from "@/models";
import { spacing } from "@/theme";

import type { SectionProps } from "./types";

export function PersonalFields({ form, onChange, errors }: SectionProps) {
  const dobError = !!errors.dateOfBirth;
  return (
    <>
      <TextField
        label="Name"
        value={form.name}
        onChangeText={(name) => onChange({ name })}
        error={errors.name}
        autoCapitalize="words"
        autoComplete="name"
        maxLength={100}
      />
      <FieldGroup label="Date of birth" error={errors.dateOfBirth} hint="Used to work out your age">
        <View style={styles.row}>
          <View style={styles.flex}>
            <TextField
              label="Day"
              placeholder="DD"
              value={form.birthDay}
              onChangeText={(birthDay) => onChange({ birthDay })}
              keyboardType="number-pad"
              maxLength={2}
              error={dobError ? " " : undefined}
            />
          </View>
          <View style={styles.flex}>
            <TextField
              label="Month"
              placeholder="MM"
              value={form.birthMonth}
              onChangeText={(birthMonth) => onChange({ birthMonth })}
              keyboardType="number-pad"
              maxLength={2}
              error={dobError ? " " : undefined}
            />
          </View>
          <View style={styles.year}>
            <TextField
              label="Year"
              placeholder="YYYY"
              value={form.birthYear}
              onChangeText={(birthYear) => onChange({ birthYear })}
              keyboardType="number-pad"
              maxLength={4}
              error={dobError ? " " : undefined}
            />
          </View>
        </View>
      </FieldGroup>
      <FieldGroup label="Gender" error={errors.gender} hint="Used only to estimate your daily calories">
        <ChoiceChips options={GENDER_LABELS} value={form.gender} onChange={(gender) => onChange({ gender })} />
      </FieldGroup>
      <View style={styles.row}>
        <View style={styles.flex}>
          <TextField
            label="Country"
            value={form.country}
            onChangeText={(country) => onChange({ country })}
            error={errors.country}
            autoCapitalize="words"
            maxLength={60}
          />
        </View>
        <View style={styles.flex}>
          <TextField
            label="City"
            value={form.city}
            onChangeText={(city) => onChange({ city })}
            error={errors.city}
            autoCapitalize="words"
            maxLength={60}
          />
        </View>
      </View>
      <FieldGroup label="Preferred language" hint="The app is in English for now. Your choice is saved for when Urdu is added.">
        <ChoiceChips options={LANGUAGE_LABELS} value={form.language} onChange={(language) => onChange({ language })} />
      </FieldGroup>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.md },
  flex: { flex: 1 },
  year: { flex: 1.4 },
});
