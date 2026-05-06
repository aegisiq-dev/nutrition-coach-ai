import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const citiesTable = pgTable("cities", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  nameUr: text("name_ur"),
  region: text("region").notNull(),
  localFoods: text("local_foods").array().notNull().default([]),
  healthTips: text("health_tips").array().notNull().default([]),
  popularDishes: text("popular_dishes").array().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCitySchema = createInsertSchema(citiesTable).omit({
  id: true,
  createdAt: true,
});

export type City = typeof citiesTable.$inferSelect;
export type InsertCity = z.infer<typeof insertCitySchema>;
