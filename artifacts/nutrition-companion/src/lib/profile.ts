import type {
  Account,
  AccountChanges,
  AccountFields,
  ActivityLevel,
  DietType,
  Gender,
  Goal,
  Language,
  MealTimeKey,
  Routine,
  UserProfile,
  WeightUnit,
} from "@/models";

import { convertWeight, weightToKg } from "./format";

export const ONBOARDING_STEPS = ["personal", "body", "goal", "lifestyle", "diet", "health"] as const;
export type ProfileSection = (typeof ONBOARDING_STEPS)[number] | "calories";

/** Used only if a finished profile somehow has no calorie target saved. */
export const FALLBACK_CALORIE_TARGET = 2000;

export const EMPTY_ACCOUNT_FIELDS: AccountFields = {
  name: null,
  dateOfBirth: null,
  gender: null,
  country: null,
  city: null,
  language: "en",
  heightCm: null,
  weightKg: null,
  weightUnit: "kg",
  notifications: { mealReminders: false, waterReminders: false, weeklySummary: false, coachTips: false },
  goal: null,
  targetWeightKg: null,
  dailyCalorieTarget: null,
  activityLevel: null,
  routine: null,
  mealTimes: {},
  dietType: null,
  prefersSouthAsian: true,
  halal: false,
  highProtein: false,
  budgetFriendly: false,
  allergies: [],
  restrictions: [],
  dislikedFoods: [],
  healthConsent: false,
  healthConsiderations: [],
};

/** The values of the profile forms: text fields are strings while being typed. */
export interface ProfileForm {
  name: string;
  birthDay: string;
  birthMonth: string;
  birthYear: string;
  gender: Gender | null;
  country: string;
  city: string;
  language: Language;
  weight: string;
  height: string;
  targetWeight: string;
  goal: Goal | null;
  activityLevel: ActivityLevel | null;
  routine: Routine | null;
  breakfastTime: string;
  lunchTime: string;
  dinnerTime: string;
  dietType: DietType | null;
  prefersSouthAsian: boolean;
  halal: boolean;
  highProtein: boolean;
  budgetFriendly: boolean;
  allergies: string[];
  restrictions: string;
  dislikedFoods: string;
  healthConsent: boolean;
  healthConsiderations: string[];
  calories: string;
}

export type FormErrors = Partial<Record<keyof ProfileForm | "dateOfBirth", string>>;

const weightText = (kg: number | null, unit: WeightUnit) => (kg === null ? "" : convertWeight(kg, unit).toFixed(1));
const numberText = (n: number | null) => (n === null ? "" : String(n));

export function accountToForm(account: AccountFields, unit: WeightUnit = "kg"): ProfileForm {
  const [year = "", month = "", day = ""] = account.dateOfBirth?.split("-") ?? [];
  return {
    name: account.name ?? "",
    birthDay: day.replace(/^0/, ""),
    birthMonth: month.replace(/^0/, ""),
    birthYear: year,
    gender: account.gender,
    country: account.country ?? "",
    city: account.city ?? "",
    language: account.language,
    weight: weightText(account.weightKg, unit),
    height: numberText(account.heightCm),
    targetWeight: weightText(account.targetWeightKg, unit),
    goal: account.goal,
    activityLevel: account.activityLevel,
    routine: account.routine,
    breakfastTime: account.mealTimes.breakfast ?? "",
    lunchTime: account.mealTimes.lunch ?? "",
    dinnerTime: account.mealTimes.dinner ?? "",
    dietType: account.dietType,
    prefersSouthAsian: account.prefersSouthAsian,
    halal: account.halal,
    highProtein: account.highProtein,
    budgetFriendly: account.budgetFriendly,
    allergies: account.allergies,
    restrictions: account.restrictions.join(", "),
    dislikedFoods: account.dislikedFoods.join(", "),
    healthConsent: account.healthConsent,
    healthConsiderations: account.healthConsiderations,
    calories: numberText(account.dailyCalorieTarget),
  };
}

const parseNumber = (text: string) => (text.trim() === "" ? NaN : Number(text.trim().replace(",", ".")));
const inRange = (text: string, min: number, max: number) => {
  const n = parseNumber(text);
  return Number.isFinite(n) && n >= min && n <= max;
};

/** "Nuts, shellfish ,, Okra" → ["Nuts", "shellfish", "Okra"], without repeats. */
export function parseList(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter((part) => {
      const key = part.toLowerCase();
      if (!part || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/** 24-hour HH:MM, e.g. "08:30". */
export function isValidTime(text: string): boolean {
  return /^([01]?\d|2[0-3]):[0-5]\d$/.test(text.trim());
}

const normaliseTime = (text: string) => text.trim().padStart(5, "0");

/** YYYY-MM-DD for a real calendar date, or null. */
export function toDateOfBirth(day: string, month: string, year: string): string | null {
  const [d, m, y] = [day, month, year].map((part) => (/^\d+$/.test(part.trim()) ? Number(part) : NaN));
  if (![d, m, y].every(Number.isFinite) || y < 1900) return null;
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function ageFromDateOfBirth(dateOfBirth: string, now: Date = new Date()): number {
  const [y, m, d] = dateOfBirth.split("-").map(Number);
  const hadBirthday = now.getMonth() + 1 > m || (now.getMonth() + 1 === m && now.getDate() >= d);
  return now.getFullYear() - y - (hadBirthday ? 0 : 1);
}

export const MIN_AGE = 13;
export const MAX_AGE = 110;

/** Problems with the given sections of the form, keyed by field. Empty when valid. */
export function validateSections(
  form: ProfileForm,
  sections: readonly ProfileSection[],
  unit: WeightUnit = "kg",
  now: Date = new Date(),
): FormErrors {
  const errors: FormErrors = {};
  const has = (section: ProfileSection) => sections.includes(section);

  if (has("personal")) {
    if (!form.name.trim()) errors.name = "Enter your name";
    const dob = toDateOfBirth(form.birthDay, form.birthMonth, form.birthYear);
    if (!dob) errors.dateOfBirth = "Enter your date of birth as day, month and year";
    else {
      const age = ageFromDateOfBirth(dob, now);
      if (age < MIN_AGE) errors.dateOfBirth = `You need to be at least ${MIN_AGE} to use this app`;
      else if (age > MAX_AGE) errors.dateOfBirth = "Check the year of birth";
    }
    if (!form.gender) errors.gender = "Choose an option";
    if (!form.country.trim()) errors.country = "Enter your country";
    if (!form.city.trim()) errors.city = "Enter your city";
  }

  if (has("body")) {
    const min = unit === "kg" ? 25 : 55;
    const max = unit === "kg" ? 300 : 660;
    const weightError = `Enter a weight between ${min} and ${max} ${unit}`;
    if (!inRange(form.weight, min, max)) errors.weight = weightError;
    if (!inRange(form.height, 100, 250)) errors.height = "Enter a height between 100 and 250 cm";
    if (!inRange(form.targetWeight, min, max)) errors.targetWeight = weightError;
  }

  if (has("goal") && !form.goal) errors.goal = "Choose your main goal";

  if (has("lifestyle")) {
    if (!form.activityLevel) errors.activityLevel = "Choose how active you are";
    if (!form.routine) errors.routine = "Choose what your days look like";
    for (const key of ["breakfastTime", "lunchTime", "dinnerTime"] as const) {
      if (form[key].trim() && !isValidTime(form[key])) errors[key] = "Use 24-hour time, like 08:30";
    }
  }

  if (has("diet")) {
    if (!form.dietType) errors.dietType = "Choose one";
    if (form.restrictions.length > 300) errors.restrictions = "Keep this under 300 characters";
    if (form.dislikedFoods.length > 300) errors.dislikedFoods = "Keep this under 300 characters";
  }

  if (has("health") && !form.healthConsent && form.healthConsiderations.length > 0) {
    errors.healthConsent = "Turn on consent to save health information";
  }

  if (has("calories") && !inRange(form.calories, 1000, 5000)) {
    errors.calories = "Enter a target between 1,000 and 5,000 kcal";
  }

  return errors;
}

/** Drops the messages for fields that were just edited, so a fixed field stops showing its error. */
export function clearErrors(errors: FormErrors, changes: Partial<ProfileForm>): FormErrors {
  const next = { ...errors };
  for (const key of Object.keys(changes) as (keyof ProfileForm)[]) {
    delete next[key];
    if (key.startsWith("birth")) delete next.dateOfBirth;
    if (key === "healthConsiderations") delete next.healthConsent;
  }
  return next;
}

/** The saved values for the given sections of a form that has passed validation. */
export function formToChanges(
  form: ProfileForm,
  sections: readonly ProfileSection[],
  unit: WeightUnit = "kg",
): Partial<AccountFields> {
  const changes: Partial<AccountFields> = {};
  const has = (section: ProfileSection) => sections.includes(section);
  const round1 = (n: number) => Math.round(n * 10) / 10;

  if (has("personal")) {
    changes.name = form.name.trim();
    changes.dateOfBirth = toDateOfBirth(form.birthDay, form.birthMonth, form.birthYear);
    changes.gender = form.gender;
    changes.country = form.country.trim();
    changes.city = form.city.trim();
    changes.language = form.language;
  }
  if (has("body")) {
    changes.weightKg = round1(weightToKg(parseNumber(form.weight), unit));
    changes.heightCm = round1(parseNumber(form.height));
    changes.targetWeightKg = round1(weightToKg(parseNumber(form.targetWeight), unit));
  }
  if (has("goal")) changes.goal = form.goal;
  if (has("lifestyle")) {
    changes.activityLevel = form.activityLevel;
    changes.routine = form.routine;
    const times: [MealTimeKey, string][] = [
      ["breakfast", form.breakfastTime],
      ["lunch", form.lunchTime],
      ["dinner", form.dinnerTime],
    ];
    changes.mealTimes = Object.fromEntries(
      times.filter(([, text]) => text.trim()).map(([key, text]) => [key, normaliseTime(text)]),
    );
  }
  if (has("diet")) {
    changes.dietType = form.dietType;
    changes.prefersSouthAsian = form.prefersSouthAsian;
    changes.halal = form.halal;
    changes.highProtein = form.highProtein;
    changes.budgetFriendly = form.budgetFriendly;
    changes.allergies = form.allergies;
    changes.restrictions = parseList(form.restrictions);
    changes.dislikedFoods = parseList(form.dislikedFoods);
  }
  if (has("health")) {
    changes.healthConsent = form.healthConsent;
    changes.healthConsiderations = form.healthConsent ? form.healthConsiderations : [];
  }
  if (has("calories")) changes.dailyCalorieTarget = Math.round(parseNumber(form.calories));
  return changes;
}

const ACTIVITY_FACTOR: Record<ActivityLevel, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
const GOAL_ADJUSTMENT: Record<Goal, number> = { lose: -500, gain: 400, muscle: 250, maintain: 0, healthy: 0 };
const GENDER_OFFSET: Record<Gender, number> = { male: 5, female: -161, other: -78 };

export interface CalorieEstimateInput {
  weightKg: number;
  heightCm: number;
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  goal: Goal;
}

/**
 * A starting daily calorie target: Mifflin-St Jeor resting energy, times an
 * activity factor, adjusted for the goal, rounded to 50 and kept within
 * 1,200 to 4,000 kcal. An estimate, not medical advice; the user can change it.
 */
export function estimateDailyCalories(input: CalorieEstimateInput): number {
  const resting = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age + GENDER_OFFSET[input.gender];
  const target = resting * ACTIVITY_FACTOR[input.activityLevel] + GOAL_ADJUSTMENT[input.goal];
  return Math.min(4000, Math.max(1200, Math.round(target / 50) * 50));
}

/** The estimate for a set of answers, or null while any input is still missing. */
export function estimateForAccount(account: AccountFields, now: Date = new Date()): number | null {
  const { weightKg, heightCm, dateOfBirth, gender, activityLevel, goal } = account;
  if (weightKg === null || heightCm === null || !dateOfBirth || !gender || !activityLevel || !goal) return null;
  return estimateDailyCalories({ weightKg, heightCm, age: ageFromDateOfBirth(dateOfBirth, now), gender, activityLevel, goal });
}

export function toUserProfile(account: AccountFields, now: Date = new Date()): UserProfile {
  return {
    ...account,
    name: account.name ?? "",
    age: account.dateOfBirth ? ageFromDateOfBirth(account.dateOfBirth, now) : null,
    heightCm: account.heightCm ?? 0,
    weightKg: account.weightKg ?? 0,
    targetWeightKg: account.targetWeightKg ?? 0,
    dailyCalorieTarget: account.dailyCalorieTarget ?? FALLBACK_CALORIE_TARGET,
  };
}

/** Where onboarding should resume, and whether it is finished. */
export function resumeStep(account: Pick<Account, "onboardingStep">): number {
  return Math.min(Math.max(account.onboardingStep, 0), ONBOARDING_STEPS.length - 1);
}

export function applyChanges(account: Account, changes: AccountChanges): Account {
  const next = { ...account, ...changes };
  if (!next.healthConsent) next.healthConsiderations = [];
  return next;
}

export function isValidEmail(text: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text.trim()) && text.trim().length <= 255;
}

export const MIN_PASSWORD_LENGTH = 8;

export function passwordProblem(password: string): string | undefined {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters`;
  if (password.length > 72) return "Use 72 characters or fewer";
  return undefined;
}
