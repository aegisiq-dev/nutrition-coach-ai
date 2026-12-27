import { StyleSheet, View } from "react-native";

import { Chip, ChoiceChips, FieldGroup, MultiChips } from "@/components/ui";
import { ALLERGY_OPTIONS, DIET_FLAG_LABELS, DIET_TYPE_LABELS, type AccountFields, type DietFlag } from "@/models";
import { spacing } from "@/theme";

type DietValue = Pick<AccountFields, "dietType" | DietFlag | "allergies">;

interface DietChoicesProps {
  value: DietValue;
  onChange: (changes: Partial<DietValue>) => void;
  dietTypeError?: string;
}

const flags = Object.keys(DIET_FLAG_LABELS) as DietFlag[];

export function DietChoices({ value, onChange, dietTypeError }: DietChoicesProps) {
  const toggleAllergy = (option: string) =>
    onChange({
      allergies: value.allergies.includes(option)
        ? value.allergies.filter((a) => a !== option)
        : [...value.allergies, option],
    });
  return (
    <>
      <FieldGroup label="Do you eat meat?" error={dietTypeError}>
        <ChoiceChips options={DIET_TYPE_LABELS} value={value.dietType} onChange={(dietType) => onChange({ dietType })} />
      </FieldGroup>
      <FieldGroup label="What matters in your meals">
        <View style={styles.row}>
          {flags.map((flag) => (
            <Chip
              key={flag}
              multi
              label={DIET_FLAG_LABELS[flag]}
              selected={value[flag]}
              onPress={() => onChange({ [flag]: !value[flag] })}
            />
          ))}
        </View>
      </FieldGroup>
      <FieldGroup label="Allergies">
        <MultiChips options={ALLERGY_OPTIONS} values={value.allergies} onToggle={toggleAllergy} />
      </FieldGroup>
    </>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm } });
