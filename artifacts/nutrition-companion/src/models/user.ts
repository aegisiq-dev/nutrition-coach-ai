export type Goal = "lose" | "gain" | "muscle" | "maintain" | "healthy";
export type Gender = "female" | "male" | "other";
export type Language = "en" | "ur";
export type DietType = "non_vegetarian" | "vegetarian";
export type WeightUnit = "kg" | "lb";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active";
export type Routine = "student" | "desk" | "physical" | "shift" | "home" | "other";
export type MealTimeKey = "breakfast" | "lunch" | "dinner";
export type MealTimes = Partial<Record<MealTimeKey, string>>;
export type DietFlag = "prefersSouthAsian" | "halal" | "highProtein" | "budgetFriendly";

export const GOAL_LABELS: Record<Goal, string> = {
  lose: "Weight loss",
  gain: "Weight gain",
  muscle: "Muscle building",
  maintain: "Maintenance",
  healthy: "Healthy eating",
};

export const GENDER_LABELS: Record<Gender, string> = {
  female: "Female",
  male: "Male",
  other: "Prefer not to say",
};

export const LANGUAGE_LABELS: Record<Language, string> = { en: "English", ur: "Urdu" };

export const DIET_TYPE_LABELS: Record<DietType, string> = {
  non_vegetarian: "Non-vegetarian",
  vegetarian: "Vegetarian",
};

export const DIET_FLAG_LABELS: Record<DietFlag, string> = {
  prefersSouthAsian: "Pakistani / South Asian food",
  halal: "Halal",
  highProtein: "High protein",
  budgetFriendly: "Budget-friendly meals",
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: "Mostly sitting",
  light: "Lightly active",
  moderate: "Moderately active",
  active: "Very active",
};

export const ROUTINE_LABELS: Record<Routine, string> = {
  student: "Student",
  desk: "Desk job",
  physical: "Physical work",
  shift: "Shift work",
  home: "At home",
  other: "Something else",
};

export const MEAL_TIME_LABELS: Record<MealTimeKey, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
};

export const ALLERGY_OPTIONS = ["Nuts", "Dairy", "Gluten", "Eggs", "Seafood", "Soy"] as const;

export const HEALTH_OPTIONS = [
  "Diabetes",
  "High blood pressure",
  "High cholesterol",
  "PCOS",
  "Thyroid",
  "Pregnancy",
] as const;

export interface NotificationPreferences {
  mealReminders: boolean;
  waterReminders: boolean;
  weeklySummary: boolean;
  coachTips: boolean;
}

export const NOTIFICATION_LABELS: Record<keyof NotificationPreferences, { title: string; detail: string }> = {
  mealReminders: { title: "Meal reminders", detail: "A nudge to log breakfast, lunch and dinner" },
  waterReminders: { title: "Water reminders", detail: "Through the day until you reach your glasses" },
  weeklySummary: { title: "Weekly summary", detail: "Your week in review every Sunday" },
  coachTips: { title: "Coach tips", detail: "Occasional suggestions based on your diary" },
};

/** Everything a person can edit about themselves. Unanswered questions are null. */
export interface AccountFields {
  name: string | null;
  /** YYYY-MM-DD */
  dateOfBirth: string | null;
  gender: Gender | null;
  country: string | null;
  city: string | null;
  language: Language;
  heightCm: number | null;
  weightKg: number | null;
  weightUnit: WeightUnit;
  notifications: NotificationPreferences;

  goal: Goal | null;
  targetWeightKg: number | null;
  dailyCalorieTarget: number | null;
  activityLevel: ActivityLevel | null;
  routine: Routine | null;
  mealTimes: MealTimes;

  dietType: DietType | null;
  prefersSouthAsian: boolean;
  halal: boolean;
  highProtein: boolean;
  budgetFriendly: boolean;
  allergies: string[];
  restrictions: string[];
  dislikedFoods: string[];

  /** Consent to store health information; conditions are only kept while it is on. */
  healthConsent: boolean;
  healthConsiderations: string[];
}

/** The signed-in person's saved record, as read from the backend. */
export interface Account extends AccountFields {
  userId: string;
  /** Index of the first onboarding step not yet saved. */
  onboardingStep: number;
  onboardingComplete: boolean;
}

export type AccountChanges = Partial<AccountFields> & { onboardingStep?: number; onboardingComplete?: boolean };

/** A completed profile, as the main screens read it. */
export interface UserProfile extends AccountFields {
  name: string;
  /** Whole years, from the date of birth. */
  age: number | null;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  dailyCalorieTarget: number;
}
