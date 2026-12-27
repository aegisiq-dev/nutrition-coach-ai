export type Goal = "lose" | "maintain" | "gain";
export type DietaryPreference = "none" | "halal" | "vegetarian";
export type WeightUnit = "kg" | "lb";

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
