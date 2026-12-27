import { create } from "zustand";

import type { DietaryPreference, Goal, WeightUnit } from "@/models";

interface PreferencesState {
  goal: Goal;
  dietaryPreference: DietaryPreference;
  weightUnit: WeightUnit;
  setGoal: (goal: Goal) => void;
  setDietaryPreference: (preference: DietaryPreference) => void;
  setWeightUnit: (unit: WeightUnit) => void;
}

/**
 * In-memory for now: these move to the user's profile row once accounts are
 * connected, so nothing is written to the device that would later conflict.
 */
export const usePreferencesStore = create<PreferencesState>((set) => ({
  goal: "maintain",
  dietaryPreference: "none",
  weightUnit: "kg",
  setGoal: (goal) => set({ goal }),
  setDietaryPreference: (dietaryPreference) => set({ dietaryPreference }),
  setWeightUnit: (weightUnit) => set({ weightUnit }),
}));
