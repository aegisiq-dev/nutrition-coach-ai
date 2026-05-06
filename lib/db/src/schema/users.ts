import {
  boolean,
  integer,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: uuid("id").primaryKey(),
  name: text("name").notNull().default(""),
  email: text("email").notNull().unique(),
  city: text("city"),
  language: text("language").notNull().default("en"),
  goal: text("goal"),
  activityLevel: text("activity_level"),
  heightCm: real("height_cm"),
  weightKg: real("weight_kg"),
  targetWeightKg: real("target_weight_kg"),
  age: integer("age"),
  gender: text("gender"),
  healthFlags: text("health_flags").array().notNull().default([]),
  foodPreferences: text("food_preferences").array().notNull().default([]),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  dailyCalorieTarget: integer("daily_calorie_target"),
  phone: text("phone"),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type User = typeof usersTable.$inferSelect;
export type InsertUser = typeof usersTable.$inferInsert;
