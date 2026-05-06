import {
  boolean,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const foodsTable = pgTable("foods", {
  id: uuid("id").defaultRandom().primaryKey(),
  nameEn: text("name_en").notNull(),
  nameUr: text("name_ur"),
  nameRomanUr: text("name_roman_ur"),
  category: text("category").notNull(),
  description: text("description"),
  caloriesPer100g: real("calories_per_100g").notNull(),
  proteinPer100g: real("protein_per_100g").notNull().default(0),
  carbsPer100g: real("carbs_per_100g").notNull().default(0),
  fatPer100g: real("fat_per_100g").notNull().default(0),
  fiberPer100g: real("fiber_per_100g"),
  typicalServingG: real("typical_serving_g").notNull().default(100),
  cities: text("cities").array().notNull().default([]),
  tags: text("tags").array().notNull().default([]),
  isDiabetesFriendly: boolean("is_diabetes_friendly").notNull().default(false),
  isHighProtein: boolean("is_high_protein").notNull().default(false),
  isFried: boolean("is_fried").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertFoodSchema = createInsertSchema(foodsTable).omit({
  id: true,
  createdAt: true,
});

export type Food = typeof foodsTable.$inferSelect;
export type InsertFood = z.infer<typeof insertFoodSchema>;
