import { Switch } from "react-native";

import { AppText, Card, FieldGroup, ListRow, MultiChips } from "@/components/ui";
import { HEALTH_OPTIONS } from "@/models";
import { colors } from "@/theme";

interface HealthFieldsProps {
  consent: boolean;
  onConsentChange: (consent: boolean) => void;
  values: readonly string[];
  onToggle: (value: string) => void;
  error?: string;
}

export const HEALTH_CONSENT_TEXT =
  "Health conditions are sensitive information. If you agree, they are stored with your account and used only to shape your food suggestions. You can withdraw consent at any time in Profile, which erases them.";

/** Health conditions can only be chosen after the person switches consent on. */
export function HealthFields({ consent, onConsentChange, values, onToggle, error }: HealthFieldsProps) {
  return (
    <>
      <AppText variant="caption" color="textMuted">
        {HEALTH_CONSENT_TEXT}
      </AppText>
      <Card padded={false}>
        <ListRow
          icon="shield"
          label="I agree to store my health information"
          right={
            <Switch
              value={consent}
              onValueChange={onConsentChange}
              accessibilityLabel="I agree to store my health information"
              trackColor={{ false: colors.border, true: colors.mintAccent }}
              thumbColor={consent ? colors.forest : colors.surface}
            />
          }
        />
      </Card>
      {consent ? (
        <FieldGroup label="Health conditions (optional)" error={error} hint="This app does not give medical advice.">
          <MultiChips options={HEALTH_OPTIONS} values={values} onToggle={onToggle} />
        </FieldGroup>
      ) : (
        <AppText variant="caption" color={error ? "danger" : "textSubtle"}>
          {error ?? "Without consent nothing about your health is stored. This step is optional."}
        </AppText>
      )}
    </>
  );
}
