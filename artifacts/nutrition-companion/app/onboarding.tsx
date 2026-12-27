import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import {
  BodyFields,
  DietChoices,
  FoodListFields,
  HealthFields,
  MealTimeFields,
  OnboardingHeader,
  PersonalFields,
} from "@/components/profile";
import { AppText, Button, Card, ChoiceChips, FieldGroup, Notice, Screen } from "@/components/ui";
import { useAccount, useSaveAccount, useSignOut } from "@/hooks/account";
import { formatNumber } from "@/lib/format";
import {
  EMPTY_ACCOUNT_FIELDS,
  ONBOARDING_STEPS,
  accountToForm,
  clearErrors,
  estimateForAccount,
  formToChanges,
  resumeStep,
  validateSections,
  type FormErrors,
  type ProfileForm,
} from "@/lib/profile";
import { ACTIVITY_LABELS, GOAL_LABELS, ROUTINE_LABELS } from "@/models";
import { errorMessage } from "@/services/errors";
import { spacing } from "@/theme";

const COPY = [
  { title: "About you", text: "A few basics so your plan fits you." },
  { title: "Your measurements", text: "Used to estimate how much energy you need each day." },
  { title: "Your main goal", text: "Pick the one that matters most right now. You can change it later." },
  { title: "Your lifestyle", text: "How your days usually look." },
  { title: "Food preferences", text: "So suggestions match what you actually eat." },
  { title: "Health considerations", text: "Optional. Skip this step if you'd rather not share." },
] as const;

const TOTAL = ONBOARDING_STEPS.length;

export default function OnboardingScreen() {
  const { data: account } = useAccount();
  const save = useSaveAccount();
  const signOut = useSignOut();
  const saved = account ?? EMPTY_ACCOUNT_FIELDS;

  // Answers saved earlier, on this or another phone, are restored once when the screen opens.
  const [form, setForm] = useState<ProfileForm>(() => accountToForm(saved));
  const [step, setStep] = useState(() => (account ? resumeStep(account) : 0));
  const [errors, setErrors] = useState<FormErrors>({});
  const onChange = (changes: Partial<ProfileForm>) => {
    setForm((current) => ({ ...current, ...changes }));
    setErrors((current) => clearErrors(current, changes));
  };

  const section = ONBOARDING_STEPS[step];
  const isLast = step === TOTAL - 1;

  const estimate = useMemo(
    () => estimateForAccount({ ...saved, ...formToChanges(form, ONBOARDING_STEPS.slice(0, TOTAL - 1)) }),
    [saved, form],
  );

  const next = async () => {
    const problems = validateSections(form, [section]);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;
    const changes = formToChanges(form, [section]);
    try {
      await save.mutateAsync({
        ...changes,
        onboardingStep: Math.max(account?.onboardingStep ?? 0, step + 1),
        ...(isLast
          ? { onboardingComplete: true, dailyCalorieTarget: saved.dailyCalorieTarget ?? estimate ?? undefined }
          : null),
      });
      if (!isLast) setStep(step + 1);
    } catch {
      // The message is shown from save.error below.
    }
  };

  const back = () => {
    setErrors({});
    save.reset();
    setStep(step - 1);
  };

  const toggleHealth = (value: string) =>
    onChange({
      healthConsiderations: form.healthConsiderations.includes(value)
        ? form.healthConsiderations.filter((v) => v !== value)
        : [...form.healthConsiderations, value],
    });

  return (
    <Screen
      header={<OnboardingHeader step={step} total={TOTAL} onBack={step > 0 ? back : undefined} onSignOut={() => signOut.mutate()} />}
      footer={<Button label={isLast ? "Finish" : "Continue"} icon={isLast ? "check" : "arrow-right"} onPress={next} loading={save.isPending} />}
    >
      <View style={styles.intro}>
        <AppText variant="display" accessibilityRole="header">
          {COPY[step].title}
        </AppText>
        <AppText color="textMuted">{COPY[step].text}</AppText>
      </View>
      {save.isError ? <Notice tone="danger" message={errorMessage(save.error)} /> : null}

      {section === "personal" ? <PersonalFields form={form} onChange={onChange} errors={errors} /> : null}
      {section === "body" ? <BodyFields form={form} onChange={onChange} errors={errors} /> : null}
      {section === "goal" ? (
        <FieldGroup label="Nutrition goal" error={errors.goal}>
          <ChoiceChips options={GOAL_LABELS} value={form.goal} onChange={(goal) => onChange({ goal })} />
        </FieldGroup>
      ) : null}
      {section === "lifestyle" ? (
        <>
          <FieldGroup label="Activity level" error={errors.activityLevel}>
            <ChoiceChips options={ACTIVITY_LABELS} value={form.activityLevel} onChange={(activityLevel) => onChange({ activityLevel })} />
          </FieldGroup>
          <FieldGroup label="Daily routine" error={errors.routine}>
            <ChoiceChips options={ROUTINE_LABELS} value={form.routine} onChange={(routine) => onChange({ routine })} />
          </FieldGroup>
          <MealTimeFields form={form} onChange={onChange} errors={errors} />
        </>
      ) : null}
      {section === "diet" ? (
        <>
          <DietChoices value={form} onChange={onChange} dietTypeError={errors.dietType} />
          <FoodListFields form={form} onChange={onChange} errors={errors} />
        </>
      ) : null}
      {section === "health" ? (
        <>
          <HealthFields
            consent={form.healthConsent}
            onConsentChange={(healthConsent) => onChange({ healthConsent })}
            values={form.healthConsiderations}
            onToggle={toggleHealth}
            error={errors.healthConsent}
          />
          {estimate !== null ? (
            <Card tone="mint" style={styles.estimate}>
              <AppText variant="overline" color="forest">
                Your starting daily target
              </AppText>
              <AppText variant="metric" color="forest">
                {formatNumber(saved.dailyCalorieTarget ?? estimate)} kcal
              </AppText>
              <AppText variant="caption" color="textMuted">
                An estimate from your age, measurements, activity and goal (Mifflin-St Jeor formula). It is not medical
                advice and you can change it in Profile.
              </AppText>
            </Card>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.xs },
  estimate: { gap: spacing.xs },
});
