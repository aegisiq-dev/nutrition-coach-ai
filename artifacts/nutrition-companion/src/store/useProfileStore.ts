import { create } from "zustand";

import { sampleProfile } from "@/data/sample";
import type { NotificationPreferences, UserProfile } from "@/models";

interface ProfileState {
  profile: UserProfile;
  /** True while the profile is the bundled demonstration profile, not an account. */
  isDemo: boolean;
  update: (changes: Partial<UserProfile>) => void;
  toggleListValue: (key: "allergies" | "healthConsiderations", value: string) => void;
  setNotification: (key: keyof NotificationPreferences, enabled: boolean) => void;
}

/**
 * In-memory for now, seeded with the demonstration profile. It moves to the
 * user's own profile row once accounts are connected, so nothing is written
 * to the device that would later conflict.
 */
export const useProfileStore = create<ProfileState>((set) => ({
  profile: sampleProfile,
  isDemo: true,
  update: (changes) => set((state) => ({ profile: { ...state.profile, ...changes } })),
  toggleListValue: (key, value) =>
    set((state) => {
      const current = state.profile[key];
      const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
      return { profile: { ...state.profile, [key]: next } };
    }),
  setNotification: (key, enabled) =>
    set((state) => ({
      profile: { ...state.profile, notifications: { ...state.profile.notifications, [key]: enabled } },
    })),
}));
