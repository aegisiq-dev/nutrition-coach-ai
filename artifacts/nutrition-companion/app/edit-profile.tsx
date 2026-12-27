import { useRouter } from "expo-router";
import { useState } from "react";

import { BodyFields, FoodListFields, MealTimeFields, PersonalFields } from "@/components/profile";
import { Button, Notice, Screen, SectionHeader, StackHeader, TextField } from "@/components/ui";
import { useProfile } from "@/hooks/account";
import { accountToForm, clearErrors, formToChanges, validateSections, type FormErrors, type ProfileForm } from "@/lib/profile";
import { errorMessage } from "@/services/errors";

/** Goal, activity, routine and the diet choices are edited as chips on the Profile tab. */
const SECTIONS = ["personal", "body", "calories", "lifestyle", "diet"] as const;

export default function EditProfileScreen() {
  const router = useRouter();
  const { profile, save } = useProfile();
  const unit = profile.weightUnit;

  const [form, setForm] = useState<ProfileForm>(() => accountToForm(profile, unit));
  const [errors, setErrors] = useState<FormErrors>({});
  const onChange = (changes: Partial<ProfileForm>) => {
    setForm((current) => ({ ...current, ...changes }));
    setErrors((current) => clearErrors(current, changes));
  };

  const submit = async () => {
    const problems = validateSections(form, SECTIONS, unit);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;
    try {
      await save.mutateAsync(formToChanges(form, SECTIONS, unit));
      if (router.canGoBack()) router.back();
      else router.replace("/profile");
    } catch {
      // The message is shown from save.error below.
    }
  };

  const invalid = Object.keys(errors).length > 0;

  return (
    <Screen header={<StackHeader title="Edit profile" />}>
      <SectionHeader title="Personal information" />
      <PersonalFields form={form} onChange={onChange} errors={errors} />

      <SectionHeader title="Measurements" />
      <BodyFields form={form} onChange={onChange} errors={errors} unit={unit} />
      <TextField
        label="Daily calorie target"
        value={form.calories}
        onChangeText={(calories) => onChange({ calories })}
        error={errors.calories}
        keyboardType="number-pad"
        suffix="kcal"
        maxLength={4}
      />

      <SectionHeader title="Meals" />
      <MealTimeFields form={form} onChange={onChange} errors={errors} />
      <FoodListFields form={form} onChange={onChange} errors={errors} />

      {invalid ? <Notice tone="danger" message="Check the highlighted fields above." /> : null}
      {save.isError ? <Notice tone="danger" message={errorMessage(save.error)} /> : null}
      <Button label="Save" icon="check" onPress={submit} loading={save.isPending} />
    </Screen>
  );
}
