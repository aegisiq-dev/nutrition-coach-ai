import { EMPTY_ACCOUNT_FIELDS } from "@/lib/profile";
import type { Account, AccountChanges, AccountFields } from "@/models";

import type { TablesInsert, TablesUpdate } from "./database.types";
import { requireClient } from "./supabase";

const HEALTH_CONSENT = "health_data";

type Row = Record<string, unknown>;
type Mapping = Partial<Record<keyof AccountFields, string>>;

/** App field → column, per table. */
const PROFILE_COLUMNS: Mapping = {
  name: "full_name",
  dateOfBirth: "date_of_birth",
  gender: "gender",
  country: "country",
  city: "city",
  language: "preferred_language",
  heightCm: "height_cm",
  weightKg: "weight_kg",
  weightUnit: "weight_unit",
  notifications: "notifications",
  healthConsiderations: "health_conditions",
};
const GOAL_COLUMNS: Mapping = {
  goal: "goal",
  targetWeightKg: "target_weight_kg",
  dailyCalorieTarget: "daily_calorie_target",
  activityLevel: "activity_level",
  routine: "daily_routine",
  mealTimes: "meal_times",
};
const DIET_COLUMNS: Mapping = {
  dietType: "diet_type",
  prefersSouthAsian: "prefers_south_asian",
  halal: "halal",
  highProtein: "high_protein",
  budgetFriendly: "budget_friendly",
  allergies: "allergies",
  restrictions: "restrictions",
  dislikedFoods: "disliked_foods",
};

const client = () => requireClient("Your profile");

const check = (error: { message: string } | null, what: string) => {
  if (error) throw new Error(`${what} couldn't be saved. ${error.message}`);
};

function toRow(changes: AccountChanges, mapping: Mapping): Row | null {
  const row: Row = {};
  for (const [field, column] of Object.entries(mapping) as [keyof AccountFields, string][]) {
    if (changes[field] !== undefined) row[column] = changes[field];
  }
  return Object.keys(row).length > 0 ? row : null;
}

function fromRow(row: Row | null, mapping: Mapping): Partial<AccountFields> {
  const fields: Record<string, unknown> = {};
  if (!row) return fields;
  for (const [field, column] of Object.entries(mapping)) {
    const value = row[column];
    if (value !== undefined && value !== null) fields[field] = value;
  }
  return fields as Partial<AccountFields>;
}

const numeric = (value: unknown) => (value === null || value === undefined ? null : Number(value));

export const profileService = {
  /** The signed-in person's saved answers, from their own rows only (enforced by row-level security). */
  async getAccount(userId: string): Promise<Account> {
    const db = client();
    const [profile, goals, diet, consent] = await Promise.all([
      db.from("profiles").select("*").eq("id", userId).maybeSingle(),
      db.from("user_goals").select("*").eq("user_id", userId).maybeSingle(),
      db.from("dietary_preferences").select("*").eq("user_id", userId).maybeSingle(),
      db.from("user_consents").select("granted").eq("user_id", userId).eq("consent_type", HEALTH_CONSENT).maybeSingle(),
    ]);
    const failed = [profile, goals, diet, consent].find((result) => result.error);
    if (failed?.error) throw new Error(`Your profile couldn't be loaded. ${failed.error.message}`);

    let profileRow = profile.data as Row | null;
    if (!profileRow) {
      // Sign-up creates the row; this covers an account that predates that. The primary key keeps it to one.
      const created = await db.from("profiles").upsert({ id: userId }, { onConflict: "id" }).select("*").single();
      if (created.error) throw new Error(`Your profile couldn't be created. ${created.error.message}`);
      profileRow = created.data as Row;
    }

    const fields: AccountFields = {
      ...EMPTY_ACCOUNT_FIELDS,
      ...fromRow(profileRow, PROFILE_COLUMNS),
      ...fromRow(goals.data as Row | null, GOAL_COLUMNS),
      ...fromRow(diet.data as Row | null, DIET_COLUMNS),
      healthConsent: consent.data?.granted === true,
    };
    return {
      ...fields,
      heightCm: numeric(fields.heightCm),
      weightKg: numeric(fields.weightKg),
      targetWeightKg: numeric(fields.targetWeightKg),
      notifications: { ...EMPTY_ACCOUNT_FIELDS.notifications, ...fields.notifications },
      userId,
      onboardingStep: Number(profileRow.onboarding_step ?? 0),
      onboardingComplete: profileRow.onboarding_completed_at != null,
    };
  },

  /** Saves only the fields given, each to its own table. */
  async saveAccount(userId: string, changes: AccountChanges): Promise<void> {
    const db = client();

    // Consent first: the database refuses health conditions without it, and erases them when it is withdrawn.
    if (changes.healthConsent !== undefined) {
      const { error } = await db
        .from("user_consents")
        .upsert(
          { user_id: userId, consent_type: HEALTH_CONSENT, granted: changes.healthConsent },
          { onConflict: "user_id,consent_type" },
        );
      check(error, "Your consent choice");
    }

    const goalRow = toRow(changes, GOAL_COLUMNS);
    if (goalRow) {
      const { error } = await db.from("user_goals").upsert({ user_id: userId, ...goalRow } as TablesInsert<"user_goals">, { onConflict: "user_id" });
      check(error, "Your goals");
    }

    const dietRow = toRow(changes, DIET_COLUMNS);
    if (dietRow) {
      const { error } = await db
        .from("dietary_preferences")
        .upsert({ user_id: userId, ...dietRow } as TablesInsert<"dietary_preferences">, { onConflict: "user_id" });
      check(error, "Your food preferences");
    }

    // The profile goes last, so onboarding is only marked finished once everything else is saved.
    const profileRow: Row = toRow(changes, PROFILE_COLUMNS) ?? {};
    if (changes.healthConsent === false) profileRow.health_conditions = [];
    if (changes.onboardingStep !== undefined) profileRow.onboarding_step = changes.onboardingStep;
    if (changes.onboardingComplete) profileRow.onboarding_completed_at = new Date().toISOString();
    if (Object.keys(profileRow).length > 0) {
      const { error } = await db.from("profiles").update(profileRow as TablesUpdate<"profiles">).eq("id", userId);
      check(error, "Your profile");
    }
  },
};
