import type { FormErrors, ProfileForm } from "@/lib/profile";

/** Every profile form section edits the same form object. */
export interface SectionProps {
  form: ProfileForm;
  onChange: (changes: Partial<ProfileForm>) => void;
  errors: FormErrors;
}
