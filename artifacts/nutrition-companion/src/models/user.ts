export type Goal = "lose" | "maintain" | "gain";
export type DietaryPreference = "none" | "halal" | "vegetarian";
export type WeightUnit = "kg" | "lb";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active";

export const GOAL_LABELS: Record<Goal, string> = {
  lose: "Lose weight",
  maintain: "Maintain",
  gain: "Gain weight",
};

export const DIET_LABELS: Record<DietaryPreference, string> = {
  none: "No preference",
  halal: "Halal",
  vegetarian: "Vegetarian",
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: "Mostly sitting",
  light: "Lightly active",
  moderate: "Moderately active",
  active: "Very active",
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

export interface UserProfile {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  dailyCalorieTarget: number;
  goal: Goal;
  activityLevel: ActivityLevel;
  dietaryPreference: DietaryPreference;
  allergies: string[];
  healthConsiderations: string[];
  weightUnit: WeightUnit;
  notifications: NotificationPreferences;
}
